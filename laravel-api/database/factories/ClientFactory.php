<?php

namespace Database\Factories;

use App\Models\Client;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Client>
 */
class ClientFactory extends Factory
{
    protected $model = Client::class;

    public function definition(): array
    {
        $name = fake()->company();

        return [
            'name'          => $name,
            'slug'          => Str::slug($name) . '-' . fake()->unique()->numberBetween(100, 9999),
            'company_email' => fake()->companyEmail(),
            'phone'         => fake()->phoneNumber(),
            'website'       => fake()->url(),
            'status'        => 'ACTIVE',
            'metadata'      => ['industry' => fake()->word()],
        ];
    }
}
