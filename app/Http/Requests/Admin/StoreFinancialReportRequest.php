<?php

namespace App\Http\Requests\Admin;

use App\Enums\FinancialReportType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Enum;

class StoreFinancialReportRequest extends FormRequest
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
        return [
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'unique:financial_reports,slug'],
            'type' => ['required', new Enum(FinancialReportType::class)],
            'period' => ['required', 'string', 'max:100'],
            'summary' => ['nullable', 'string', 'max:2000'],
            'file' => ['required', 'file', 'mimes:pdf,xlsx,xls,csv', 'max:10240'],
            'is_published' => ['boolean'],
            'published_at' => ['nullable', 'date'],
        ];
    }
}
