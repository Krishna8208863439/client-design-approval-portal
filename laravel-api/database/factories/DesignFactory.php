<?php

namespace Database\Factories;

use App\Models\Project;
use Illuminate\Database\Eloquent\Factories\Factory;

class DesignFactory extends Factory
{
    public function definition(): array
    {
        return [
            'title'       => fake()->words(4, true),
            'description' => fake()->sentence(),
            'file_url'    => 'https://via.placeholder.com/1200x800',
            'file_type'   => 'image/png',
            'public_id'   => fake()->uuid(),
            'version'     => 1,
            'status'      => 'PENDING',
            'project_id'  => Project::factory(),
        ];
    }
}
