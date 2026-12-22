<?php

namespace App\Http\Requests\Admin;

use App\Enums\FinancialReportType;
use App\Models\FinancialReport;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Enum;

class UpdateFinancialReportRequest extends FormRequest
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
        /** @var FinancialReport|null $report */
        $report = $this->route('financialReport');

        return [
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', Rule::unique('financial_reports', 'slug')->ignore($report?->id)],
            'type' => ['required', new Enum(FinancialReportType::class)],
            'period' => ['required', 'string', 'max:100'],
            'summary' => ['nullable', 'string', 'max:2000'],
            'file' => ['nullable', 'file', 'mimes:pdf,xlsx,xls,csv', 'max:10240'],
            'is_published' => ['boolean'],
            'published_at' => ['nullable', 'date'],
        ];
    }
}
