<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
| Compromissos da agenda. Inseridos direto no banco pelo usuário; a API só lê.
| category: work, personal | starts_at/ends_at com fuso horário
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('agenda_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title');
            $table->timestampTz('starts_at')->index();
            $table->timestampTz('ends_at');
            $table->string('location')->nullable();
            $table->string('category')->default('work');
            $table->json('attendee_initials')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('agenda_events');
    }
};
