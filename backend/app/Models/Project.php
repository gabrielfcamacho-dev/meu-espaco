<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'description', 'status', 'progress', 'color', 'team_initials'])]
class Project extends Model
{
    protected function casts(): array
    {
        return [
            'progress' => 'integer',
            'team_initials' => 'array',
        ];
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function agendaEvents(): HasMany
    {
        return $this->hasMany(AgendaEvent::class);
    }
}
