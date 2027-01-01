<?php

namespace Database\Factories;

use App\Models\Client;
use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Project>
 */
class ProjectFactory extends Factory
{
    protected $model = Project::class;

    public function definition(): array
    {
        return [
            'name'        => fake()->catchPhrase(),
            'description' => fake()->paragraph(),
            'status'      => 'ACTIVE',
            'designer_id' => User::factory(),
            'client_id'   => Client::factory(),
        ];
    }
}
