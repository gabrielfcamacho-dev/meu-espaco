<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
| Resumos de notícias. Inseridos direto no banco pelo usuário; a API só lê.
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('news_summaries', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('summary');
            $table->string('category');
            $table->string('source');
            $table->unsignedSmallInteger('reading_minutes')->default(1);
            $table->date('published_at')->index();
            $table->string('url')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('news_summaries');
    }
};
