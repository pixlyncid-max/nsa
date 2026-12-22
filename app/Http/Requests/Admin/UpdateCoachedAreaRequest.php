<?php

namespace App\Http\Requests\Admin;

use App\Enums\CoachedAreaStatus;
use App\Models\CoachedArea;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Enum;

class UpdateCoachedAreaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isStaff() ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var CoachedArea|null $area */
        $area = $this->route('coachedArea');

        return [
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', Rule::unique('coached_areas', 'slug')->ignore($area?->id)],
            'summary' => ['nullable', 'string', 'max:1000'],
            'description' => ['nullable', 'string'],
            'province_id' => ['nullable', 'integer', 'exists:provinces,id'],
            'regency_id' => ['nullable', 'integer', 'exists:regencies,id'],
            'district_id' => ['nullable', 'integer', 'exists:districts,id'],
            'village_id' => ['nullable', 'integer', 'exists:villages,id'],
            'progress_percent' => ['required', 'integer', 'min:0', 'max:100'],
            'status' => ['required', new Enum(CoachedAreaStatus::class)],
            'cover' => ['nullable', 'image', 'max:4096'],
            'remove_cover' => ['boolean'],
            'gallery_files' => ['nullable', 'array', 'max:10'],
            'gallery_files.*' => ['image', 'max:4096'],
            'removed_gallery' => ['nullable', 'array'],
            'removed_gallery.*' => ['string'],
            'is_published' => ['boolean'],
        ];
    }
}
