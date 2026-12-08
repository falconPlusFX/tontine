<?php

namespace Tests\Feature\Api\V1;

use App\Models\Contribution;
use App\Models\ContributionPeriod;
use App\Models\PayoutTurn;
use App\Models\Tontine;
use App\Models\TontineMember;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ContributionTest extends TestCase
{
    use RefreshDatabase;

    public function test_manager_can_create_and_list_an_open_period(): void
    {
        [$user, $tontine] = $this->createManagerAndTontine();
        $this->actingAs($user);

        $this->postJson("/api/v1/tontines/{$tontine->id}/periods", [
            'label' => 'Cotisation de décembre',
            'due_date' => '2026-12-10',
        ])->assertCreated()
            ->assertJsonPath('expected_amount', 5000);

        $this->getJson("/api/v1/tontines/{$tontine->id}/periods")
            ->assertOk()
            ->assertJsonFragment(['label' => 'Cotisation de décembre', 'expected_amount' => 5000]);
    }

    public function test_manager_can_record_payment_within_the_period_limit(): void
    {
        [$user, $tontine, $member] = $this->createManagerAndTontine();
        $period = ContributionPeriod::create([
            'tontine_id' => $tontine->id,
            'label' => 'Cotisation de décembre',
            'due_date' => '2026-12-10',
            'expected_amount' => 5000,
            'status' => 'open',
        ]);
        $this->actingAs($user);

        $this->postJson('/api/v1/contributions', [
            'tontine_id' => $tontine->id,
            'period_id' => $period->id,
            'member_id' => $member->id,
            'amount' => 3000,
            'payment_method' => 'cash',
            'paid_at' => '2026-12-03',
        ])->assertCreated()
            ->assertJsonPath('amount', 3000);

        $this->assertDatabaseHas('audit_logs', [
            'actor_id' => $user->id,
            'tontine_id' => $tontine->id,
            'action' => 'contribution.recorded',
            'entity_type' => Contribution::class,
        ]);
    }

    public function test_manager_cannot_record_more_than_the_period_amount(): void
    {
        [$user, $tontine, $member] = $this->createManagerAndTontine();
        $period = ContributionPeriod::create([
            'tontine_id' => $tontine->id,
            'label' => 'Cotisation de décembre',
            'due_date' => '2026-12-10',
            'expected_amount' => 5000,
            'status' => 'open',
        ]);
        $this->actingAs($user);

        $this->postJson('/api/v1/contributions', [
            'tontine_id' => $tontine->id,
            'period_id' => $period->id,
            'member_id' => $member->id,
            'amount' => 6000,
            'payment_method' => 'cash',
            'paid_at' => '2026-12-03',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('amount');
    }

    public function test_manager_can_update_a_member_without_duplicating_phone_numbers(): void
    {
        [$user, $tontine, $member] = $this->createManagerAndTontine();
        $this->actingAs($user);

        $this->patchJson("/api/v1/tontines/{$tontine->id}/members/{$member->id}", [
            'full_name' => 'Nouveau nom',
            'phone' => '+22670000005',
            'role' => 'treasurer',
        ])->assertOk()
            ->assertJsonPath('full_name', 'Nouveau nom')
            ->assertJsonPath('phone', '+22670000005')
            ->assertJsonPath('role', 'treasurer');

        $this->patchJson("/api/v1/tontines/{$tontine->id}/members/{$member->id}", [
            'phone' => $user->phone,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('phone');
    }

    public function test_manager_can_reverse_a_contribution_without_erasing_its_history(): void
    {
        [$user, $tontine, $member] = $this->createManagerAndTontine();
        $period = ContributionPeriod::create([
            'tontine_id' => $tontine->id,
            'label' => 'Cotisation de décembre',
            'due_date' => '2026-12-10',
            'expected_amount' => 5000,
            'status' => 'open',
        ]);
        $this->actingAs($user);

        $payment = $this->postJson('/api/v1/contributions', [
            'tontine_id' => $tontine->id,
            'period_id' => $period->id,
            'member_id' => $member->id,
            'amount' => 5000,
            'payment_method' => 'cash',
        ])->assertCreated();

        $this->postJson("/api/v1/contributions/{$payment->json('id')}/reverse", [
            'reason' => 'Paiement enregistré par erreur',
        ])->assertOk()
            ->assertJsonPath('status', 'reversal')
            ->assertJsonPath('amount', -5000);

        $this->assertDatabaseHas('contributions', [
            'id' => $payment->json('id'),
            'status' => 'reversed',
        ]);
        $this->assertDatabaseCount('contributions', 2);

        $this->postJson("/api/v1/contributions/{$payment->json('id')}/reverse", [
            'reason' => 'Nouvelle tentative d’annulation',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('contribution');
    }

    public function test_manager_is_not_allowed_to_pay_as_a_participant(): void
    {
        [$user, $tontine] = $this->createManagerAndTontine();
        $manager = $tontine->members()->where('role', 'manager')->firstOrFail();
        $period = ContributionPeriod::create([
            'tontine_id' => $tontine->id,
            'label' => 'Cotisation de décembre',
            'due_date' => '2026-12-10',
            'expected_amount' => 5000,
            'status' => 'open',
        ]);
        $this->actingAs($user);

        $this->postJson('/api/v1/contributions', [
            'tontine_id' => $tontine->id,
            'period_id' => $period->id,
            'member_id' => $manager->id,
            'amount' => 5000,
            'payment_method' => 'cash',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('member_id');
    }

    public function test_expected_total_multiplies_period_amount_by_active_members(): void
    {
        [$user, $tontine] = $this->createManagerAndTontine();
        TontineMember::create([
            'tontine_id' => $tontine->id,
            'full_name' => 'Membre actif',
            'phone' => '+22670000003',
            'role' => 'member',
            'status' => 'active',
            'joined_at' => '2026-12-01',
        ]);
        foreach (['2026-12-10', '2027-01-10'] as $date) {
            ContributionPeriod::create([
                'tontine_id' => $tontine->id,
                'label' => 'Cotisation',
                'due_date' => $date,
                'expected_amount' => 5000,
                'status' => 'open',
            ]);
        }
        $this->actingAs($user);

        $this->getJson('/api/v1/tontines')
            ->assertOk()
            ->assertJsonPath('data.0.expected_amount', 20000)
            ->assertJsonPath('data.0.members_count', 3)
            ->assertJsonPath('data.0.additional_members_count', 2);

        $this->getJson('/api/v1/dashboard')
            ->assertOk()
            ->assertJsonPath('expected_amount', 20000);
    }

    public function test_manager_can_add_a_person_without_an_account_and_the_limit_excludes_the_manager(): void
    {
        [$user, $tontine] = $this->createManagerAndTontine();
        $tontine->update(['additional_members_limit' => 2, 'duration_months' => 2]);
        $this->actingAs($user);

        $addedMember = $this->postJson("/api/v1/tontines/{$tontine->id}/members", [
            'full_name' => 'Awa Traoré',
            'phone' => '+22670000003',
        ]);
        $addedMember->assertCreated()
            ->assertJsonPath('full_name', 'Awa Traoré')
            ->assertJsonPath('user_id', null);

        $this->postJson("/api/v1/tontines/{$tontine->id}/members", [
            'full_name' => 'Moussa Traoré',
            'phone' => '+22670000004',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('member');

        $this->assertDatabaseCount('tontine_members', 3);
        $this->assertDatabaseHas('payout_turns', [
            'tontine_id' => $tontine->id,
            'member_id' => $addedMember->json('id'),
            'turn_number' => 2,
            'planned_date' => '2027-01-01 00:00:00',
        ]);
    }

    public function test_schedule_initialization_backfills_monthly_periods_and_is_idempotent(): void
    {
        [$user, $tontine] = $this->createManagerAndTontine();
        $this->actingAs($user);

        $this->postJson("/api/v1/tontines/{$tontine->id}/schedule/initialize")->assertOk();
        $this->postJson("/api/v1/tontines/{$tontine->id}/schedule/initialize")->assertOk();

        $this->assertDatabaseCount('contribution_periods', 10);
        $this->assertDatabaseCount('payout_turns', 1);
        $this->assertDatabaseHas('payout_turns', [
            'tontine_id' => $tontine->id,
            'turn_number' => 1,
            'planned_date' => '2026-12-01 00:00:00',
        ]);
    }

    public function test_rotative_payout_waits_for_all_monthly_contributions_and_uses_the_full_pot(): void
    {
        [$user, $tontine, $firstParticipant] = $this->createManagerAndTontine();
        $tontine->update(['additional_members_limit' => 2, 'duration_months' => 2]);
        $this->actingAs($user);

        $this->postJson("/api/v1/tontines/{$tontine->id}/members", [
            'full_name' => 'Deuxième participant',
            'phone' => '+22670000004',
        ])->assertCreated();

        $firstTurn = PayoutTurn::query()->where('tontine_id', $tontine->id)->where('turn_number', 1)->firstOrFail();
        $period = ContributionPeriod::query()
            ->where('tontine_id', $tontine->id)
            ->whereDate('due_date', $firstTurn->planned_date)
            ->firstOrFail();

        $secondParticipant = TontineMember::query()
            ->where('tontine_id', $tontine->id)
            ->where('phone', '+22670000004')
            ->firstOrFail();

        $this->patchJson("/api/v1/payout-turns/{$firstTurn->id}/beneficiary", [
            'member_id' => $secondParticipant->id,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('payout');

        $this->postJson("/api/v1/payout-turns/{$firstTurn->id}/confirm", [
            'amount' => 10000,
            'payment_method' => 'cash',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('payout');

        foreach ([$firstParticipant, $secondParticipant] as $member) {
            $this->postJson('/api/v1/contributions', [
                'tontine_id' => $tontine->id,
                'period_id' => $period->id,
                'member_id' => $member->id,
                'amount' => 5000,
                'payment_method' => 'cash',
            ])->assertCreated();
        }

        $this->getJson("/api/v1/tontines/{$tontine->id}/periods?include_payments=1")
            ->assertOk()
            ->assertJsonFragment(['member_id' => $firstParticipant->id, 'amount' => 5000]);

        $this->patchJson("/api/v1/payout-turns/{$firstTurn->id}/beneficiary", [
            'member_id' => $secondParticipant->id,
        ])->assertOk()
            ->assertJsonPath('data.0.member_id', $secondParticipant->id)
            ->assertJsonPath('data.0.status', 'selected')
            ->assertJsonPath('data.1.member_id', $firstParticipant->id);

        $this->postJson("/api/v1/payout-turns/{$firstTurn->id}/confirm", [
            'amount' => 9000,
            'payment_method' => 'cash',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('amount');

        $this->postJson("/api/v1/payout-turns/{$firstTurn->id}/confirm", [
            'amount' => 10000,
            'payment_method' => 'cash',
        ])->assertCreated()
            ->assertJsonPath('amount', 10000)
            ->assertJsonPath('member_id', $secondParticipant->id);
    }

    public function test_tontine_creation_persists_member_limit_duration_and_end_date(): void
    {
        [$user] = $this->createManagerAndTontine();
        $this->actingAs($user);
        $members = [];
        for ($number = 1; $number <= 10; $number++) {
            $members[] = [
                'full_name' => "Participant {$number}",
                'phone' => sprintf('+226%08d', 100 + $number),
            ];
        }

        $this->postJson('/api/v1/tontines', [
            'name' => 'Épargne de dix mois',
            'description' => '',
            'type' => 'rotative',
            'contribution_amount' => 5000,
            'frequency' => 'monthly',
            'start_date' => '2026-12-03',
            'additional_members_limit' => 10,
            'duration_months' => 10,
            'members' => $members,
        ])->assertCreated()
            ->assertJsonPath('additional_members_limit', 10)
            ->assertJsonPath('duration_months', 10);

        $this->assertDatabaseCount('contribution_periods', 10);
        $this->assertDatabaseCount('payout_turns', 10);
        $this->assertDatabaseCount('tontine_members', 13);
        $this->assertDatabaseHas('tontines', [
            'name' => 'Épargne de dix mois',
            'additional_members_limit' => 10,
            'duration_months' => 10,
            'end_date' => '2027-10-03 00:00:00',
        ]);

        $this->postJson('/api/v1/tontines', [
            'name' => 'Liste incomplète',
            'description' => '',
            'type' => 'rotative',
            'contribution_amount' => 5000,
            'frequency' => 'monthly',
            'start_date' => '2026-12-03',
            'additional_members_limit' => 2,
            'duration_months' => 2,
            'members' => [$members[0]],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('members');
    }

    public function test_manager_can_delete_an_empty_tontine_and_its_schedule(): void
    {
        [$user, $tontine] = $this->createManagerAndTontine();
        $this->actingAs($user);

        $this->postJson("/api/v1/tontines/{$tontine->id}/schedule/initialize")->assertOk();
        $this->deleteJson("/api/v1/tontines/{$tontine->id}")->assertOk();

        $this->assertDatabaseMissing('tontines', ['id' => $tontine->id]);
        $this->assertDatabaseCount('tontine_members', 0);
        $this->assertDatabaseCount('payout_turns', 0);
        $this->assertDatabaseCount('contribution_periods', 0);
    }

    public function test_tontine_update_preserves_scheduled_financial_terms(): void
    {
        [$user, $tontine] = $this->createManagerAndTontine();
        $this->actingAs($user);
        $this->postJson("/api/v1/tontines/{$tontine->id}/schedule/initialize")->assertOk();

        $this->patchJson("/api/v1/tontines/{$tontine->id}", [
            'name' => 'Nom mis à jour',
            'description' => 'Description mise à jour',
            'status' => 'paused',
        ])->assertOk()
            ->assertJsonPath('name', 'Nom mis à jour')
            ->assertJsonPath('status', 'paused');

        $this->patchJson("/api/v1/tontines/{$tontine->id}", [
            'contribution_amount' => 7000,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('schedule');

        $this->assertDatabaseHas('tontines', [
            'id' => $tontine->id,
            'contribution_amount' => 5000,
        ]);
    }

    public function test_manager_cannot_delete_a_tontine_with_contribution_history(): void
    {
        [$user, $tontine, $member] = $this->createManagerAndTontine();
        $period = ContributionPeriod::create([
            'tontine_id' => $tontine->id,
            'label' => 'Cotisation de décembre',
            'due_date' => '2026-12-10',
            'expected_amount' => 5000,
            'status' => 'open',
        ]);
        $this->actingAs($user);

        $this->postJson('/api/v1/contributions', [
            'tontine_id' => $tontine->id,
            'period_id' => $period->id,
            'member_id' => $member->id,
            'amount' => 5000,
            'payment_method' => 'cash',
        ])->assertCreated();

        $this->deleteJson("/api/v1/tontines/{$tontine->id}")
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Impossible de supprimer une tontine ayant des opérations financières.');

        $this->assertDatabaseHas('tontines', ['id' => $tontine->id]);
    }

    private function createManagerAndTontine(): array
    {
        $user = User::create([
            'name' => 'Gestionnaire',
            'phone' => '+22670000001',
            'email' => null,
            'password' => 'secret-password',
        ]);
        $tontine = Tontine::create([
            'name' => 'Tontine de test',
            'description' => 'Test',
            'type' => 'rotative',
            'contribution_amount' => 5000,
            'frequency' => 'monthly',
            'currency' => 'XOF',
            'start_date' => '2026-12-01',
            'additional_members_limit' => 10,
            'duration_months' => 10,
            'status' => 'active',
            'created_by' => $user->id,
        ]);
        TontineMember::create([
            'tontine_id' => $tontine->id,
            'user_id' => $user->id,
            'full_name' => $user->name,
            'phone' => $user->phone,
            'role' => 'manager',
            'status' => 'active',
            'joined_at' => '2026-12-01',
        ]);
        $member = TontineMember::create([
            'tontine_id' => $tontine->id,
            'full_name' => 'Participant de test',
            'phone' => '+22670000002',
            'role' => 'member',
            'status' => 'active',
            'joined_at' => '2026-12-01',
        ]);

        return [$user, $tontine, $member];
    }
}
