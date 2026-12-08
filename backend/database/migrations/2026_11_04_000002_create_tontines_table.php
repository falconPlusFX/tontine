<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('tontines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->string('name', 120);
            $table->text('description')->nullable();
            $table->string('type', 30);
            $table->unsignedBigInteger('contribution_amount');
            $table->char('currency', 3)->default('XOF');
            $table->string('frequency', 20);
            $table->date('start_date');
            $table->date('end_date')->nullable();
            $table->string('status', 20)->default('draft');
            $table->timestamps();
            $table->index(['status', 'start_date']);
            $table->index(['created_by', 'status']);
        });
    }
    public function down(): void { Schema::dropIfExists('tontines'); }
};
