# Workday AutoFill

Chrome extension MVP for autofilling Workday job application forms.

Built as a take-home assignment prototype. Demo mode loads sample resume data locally — no API key or build step required.

## Setup

1. Clone or download this folder
2. Open `chrome://extensions`
3. Enable **Developer mode**
4. Click **Load unpacked** and select the project folder

## Usage

1. Open a Workday job application (`*.myworkdayjobs.com` or `*.myworkday.com`)
2. Click the extension icon
3. Upload any PDF resume — a sample profile loads automatically
4. Click **Autofill This Page** or **Fill & Navigate Steps**

The extension skips fields that are already filled, handles multi-step forms, and asks for confirmation before submit.

## Project structure

```
manifest.json
popup/          UI and profile loading
content/        Autofill engine and step navigation
services/       Resume profile data (demo mode)
utils/          Semantic field matching
assets/         Icon and page overlay styles
```

## How it works

1. Uploading a resume loads structured JSON into `chrome.storage.local`
2. The content script matches Workday fields using label, placeholder, and nearby text
3. Autofill dispatches native input/change/blur events so Workday picks up values
4. A `MutationObserver` refills fields when new steps load dynamically

## Demo profile

Defined in `services/aiService.js`:

| Field | Value |
|-------|-------|
| Name | Parag Patwa |
| Email | paragpatwa10@gmail.com |
| Phone | 8770072967 |
| Skills | React, Node.js, JavaScript |

## Limitations

- Demo mode only — PDF content is not actually parsed
- Tested against common Workday field patterns; real tenants vary
- Semantic mapping is keyword-based and won't cover custom questions
- File upload fields and assessments are not handled

## Possible next steps

- Real PDF parsing and OpenAI integration
- Per-company field mapping overrides
- Profile export/import
