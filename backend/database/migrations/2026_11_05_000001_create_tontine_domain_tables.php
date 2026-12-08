<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (!Schema::hasColumn('users', 'is_platform_admin')) {
            Schema::table('users', function (Blueprint $table) {
                $table->boolean('is_platform_admin')->default(false);
            });
        }

        Schema::create('contribution_periods', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tontine_id')->constrained()->cascadeOnDelete();
            $table->string('label',100);
            $table->date('due_date');
            $table->unsignedBigInteger('expected_amount');
            $table->string('status',20)->default('open');
            $table->timestamps();
            $table->index(['tontine_id','due_date']);
        });

        Schema::create('contributions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tontine_id')->constrained()->restrictOnDelete();
            $table->foreignId('period_id')->constrained('contribution_periods')->restrictOnDelete();
            $table->foreignId('member_id')->constrained('tontine_members')->restrictOnDelete();
            $table->foreignId('recorded_by')->constrained('users')->restrictOnDelete();
            $table->bigInteger('amount');
            $table->string('payment_method',30);
            $table->string('reference',120)->nullable();
            $table->timestampTz('paid_at');
            $table->string('status',20)->default('confirmed');
            $table->string('idempotency_key',100)->nullable()->unique();
            $table->foreignId('reversal_of_id')->nullable()->constrained('contributions')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index(['tontine_id','paid_at']);
            $table->index(['period_id','member_id','status']);
        });

        Schema::create('payout_turns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tontine_id')->constrained()->cascadeOnDelete();
            $table->foreignId('member_id')->constrained('tontine_members')->restrictOnDelete();
            $table->unsignedInteger('turn_number');
            $table->date('planned_date')->nullable();
            $table->string('status',20)->default('pending');
            $table->timestamps();
            $table->unique(['tontine_id','turn_number']);
        });

        Schema::create('payouts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tontine_id')->constrained()->restrictOnDelete();
            $table->foreignId('payout_turn_id')->unique()->constrained('payout_turns')->restrictOnDelete();
            $table->foreignId('member_id')->constrained('tontine_members')->restrictOnDelete();
            $table->unsignedBigInteger('amount');
            $table->string('payment_method',30);
            $table->string('reference',120)->nullable();
            $table->timestampTz('paid_at');
            $table->foreignId('confirmed_by')->constrained('users')->restrictOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

    }

    public function down(): void
    {
        Schema::dropIfExists('payouts');
        Schema::dropIfExists('payout_turns');
        Schema::dropIfExists('contributions');
        Schema::dropIfExists('contribution_periods');
        if (Schema::hasColumn('users', 'is_platform_admin')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('is_platform_admin');
            });
        }
    }
};
