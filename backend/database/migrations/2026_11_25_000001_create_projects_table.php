<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
| Projetos do painel. Inseridos direto no banco pelo usuário; a API só lê.
| status: active, review, planning | color: violet, orange, green, blue | progress: 0 a 100
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('description')->nullable();
            $table->string('status')->default('active');
            $table->unsignedSmallInteger('progress')->default(0);
            $table->string('color')->default('violet');
            $table->json('team_initials')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('projects');
    }
};
