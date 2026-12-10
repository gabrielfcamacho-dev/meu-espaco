<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['title', 'summary', 'category', 'source', 'reading_minutes', 'published_at', 'url'])]
class NewsSummary extends Model
{
    protected function casts(): array
    {
        return [
            'published_at' => 'date',
            'reading_minutes' => 'integer',
        ];
    }
}
