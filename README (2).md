# Document Extraction Workflow

An n8n workflow that reads invoice and order PDFs, extracts the key fields with an LLM, checks the numbers, and saves each result with a clear status: **Passed** or **Needs review**.

Built to show how a manual accounts-payable step (typing invoice data into a system and checking the totals) becomes a short, reviewable automation.

## Demo video

[Watch the 52-second demo on Loom](https://www.loom.com/share/d9af4afe508444d9a9e68df64ef53abc)

## What it does

1. A user uploads a PDF through an n8n form.
2. Gemini reads the PDF and returns the fields as JSON, forced into a fixed schema.
3. A validation step checks the result:
   - required fields are present (number, date, supplier, customer, currency)
   - invoices carry a supplier VAT ID
   - each line: quantity × unit price = amount
   - line items add up to the net total
   - VAT amount = VAT rate × net total
   - net total + VAT = gross total
4. The result is saved to Supabase with its status and a plain-language list of issues.

## Demo results

| Sample | Type | Status | Issues found |
|---|---|---|---|
| 01-invoice-en.pdf | Invoice, GBP, 20% VAT | Passed | – |
| 02-rechnung-de.pdf | German invoice, EUR, 19% VAT | Passed | – |
| 03-order-confirmation.pdf | Order confirmation, EUR, 21% VAT | Passed | – |
| 04-invoice-with-error.pdf | Invoice, EUR, 23% VAT | Needs review | Missing supplier VAT ID. Total 1150 does not match net + VAT (1076.25) |

Sample 04 contains two planted mistakes. The workflow catches both.

## Architecture

```mermaid
flowchart LR
    A[n8n Form<br>PDF upload] --> B[Extract from File<br>PDF to Base64]
    B --> C[HTTP Request<br>Gemini generateContent<br>JSON schema output]
    C --> D[Code<br>validation rules]
    D --> E[(Supabase<br>extracted_documents)]
```

## Tools

- **n8n** (self-hosted with Docker): workflow, form, validation
- **Google Gemini API** (`gemini-3.5-flash-lite`): PDF reading and structured extraction
- **Supabase** (Postgres): results storage, public read-only for the demo
- **Cost:** €0 per month (Gemini free tier, Supabase free plan, local n8n)

## Repository files

| File | Purpose |
|---|---|
| 01-invoice-en.pdf, 02-rechnung-de.pdf, 03-order-confirmation.pdf, 04-invoice-with-error.pdf | four fictional sample documents |
| extraction-schema.json | fields the model has to return |
| gemini-request-body.json | request body for the Gemini API |
| validate-extraction.js | validation rules (n8n Code node) |
| workflow.json | exported n8n workflow |
| 01-extracted-documents.sql | results table and access rules (Supabase) |

## Setup

### 1. Supabase
1. Create a free project.
2. Open SQL Editor → New query, paste `01-extracted-documents.sql`, and run it.
3. Copy the Project URL and the secret (service_role) key from Project Settings → API Keys.

### 2. n8n with Docker
```
docker volume create n8n_data
docker run -it --rm --name n8n -p 5678:5678 -v n8n_data:/home/node/.n8n docker.n8n.io/n8nio/n8n
```
Open http://localhost:5678 and create the local owner account.

### 3. Credentials in n8n
- **Google Gemini (PaLM) API:** API key from Google AI Studio
- **Supabase API:** Project URL and secret key

### 4. Import the workflow
Workflows → Import from file → `workflow.json`. Select your two credentials in the HTTP Request and Supabase nodes.

### 5. Run
Click **Execute workflow**, upload a sample PDF in the form, and check the `extracted_documents` table.

## Design decisions

- **Schema-forced output.** Gemini returns JSON that matches `extraction-schema.json`, so the validation step never has to parse free text.
- **Checks in code, not in the prompt.** The model extracts. Plain JavaScript checks the maths, so every "Needs review" comes with a reason a person can verify.
- **Human review stays in the loop.** The workflow never "fixes" a document. It flags issues for a person to decide.
- **Fictional data only.** The samples use invented companies. On the Gemini free tier, Google may use submitted content to improve its models, so real invoices belong on a paid tier.

## Author

L. Nwafor – AI & Business Automation Specialist · [GitHub](https://github.com/Lnwafor)
