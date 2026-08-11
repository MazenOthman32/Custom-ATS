# Instructor ATS Dashboard

A customized browser-based MVP for the Instructor Application sheet.

## Run
1. Keep `index.html`, `styles.css`, `app.js`, and `sample-data.csv` in the same folder.
2. Open `index.html` in a modern browser.
3. Use Upload CSV to load the sheet.
4. Use ATS Criteria to adjust weights.
5. Export Results to download the screening output.

## Current pipeline
Track -> Teaching Sample gate -> Track-specific ATS scoring -> Decision.

## Important
The browser MVP does not verify private Google Drive links. A Drive link can be detected as a sample link, but true access/content validation needs Google Drive API/OAuth or a backend service.

## Production upgrade
For a real deployed system, add:
- Google OAuth + Drive API
- Google Sheets API
- PDF/DOCX CV text extraction
- LLM-based CV evidence extraction
- Server-side scoring
- User login/roles
- Database + audit log
- Real-time dashboard
