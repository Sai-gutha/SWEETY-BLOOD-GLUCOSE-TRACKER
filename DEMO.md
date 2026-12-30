# Sweety in three minutes

Before recording, start the stack and seed the local demo. Open the sign-in page, the schema and a terminal at the project root. Keep environment files and cookies off screen. Use synthetic records throughout.

| Time      | Show and explain                                                                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0:00–0:20 | Sign in as Demo Patient. “Sweety lets me record glucose readings, find older entries and compare calendar periods.”                                                            |
| 0:20–0:45 | Point out the selected date, three readings and one open slot. Show the average and hover over a chart point. A gap means no data for that day.                                |
| 0:45–1:10 | Choose Add under After dinner. Enter 128 and save. Watch the count become four and the summary change. Refresh to show persistence.                                            |
| 1:10–1:30 | Click Add Reading again. Enter 601 to show range validation. Change it to 115 and submit to show the daily limit. Cancel.                                                      |
| 1:30–1:50 | Edit the dinner value to 135. Show the new average. Delete it and confirm. The open slot returns and the demo is back to three readings.                                       |
| 1:50–2:20 | Filter My Readings by slot and change pages. In Reports choose a past day. Compare the visible date ranges, then explain that monthly averages count every reading once.       |
| 2:20–2:40 | Show the slot check and unique key in server/database/schema.sql. Run npm test with the separate test database ready. Highlight the simultaneous duplicate test.               |
| 2:40–3:00 | Follow a save from React through Fetch and Express to PostgreSQL. Explain that Express checks the session and scopes the write to that user. Finish with the mobile dashboard. |
