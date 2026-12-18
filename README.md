# Job Lens

Job Lens is a Chrome extension for LinkedIn Jobs. It filters the results already on the page, keeps your current listing visible while you read, and helps you spot requirements in a job description.

## Install

1. Download the [source archive](https://github.com/deonisivanov/job-lens/archive/refs/heads/main.zip) and extract it, or clone this repository.
2. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Choose **Load unpacked** and select the folder containing `manifest.json`. Keep that folder in place.
4. Open [LinkedIn Jobs](https://www.linkedin.com/jobs/search/) or refresh an existing search tab. Expand **Job Lens** in the lower left. Drag its header to move it.

To update, replace the files or pull the latest changes, click **Reload** on the extension card, and refresh your LinkedIn tabs. No build step or API key is required.

## Simple mode

Select **Simple** to use four independent exclusions. Each selected button hides matching listings.

| Button | Listings it hides |
| --- | --- |
| Applied | Jobs marked as already applied to |
| Viewed | Jobs marked as viewed or opened in this mode |
| Promoted | Sponsored listings |
| Easy Apply | Listings with a quick application option |

By default, Applied and Viewed keep the current card visible until you select another job. Turn on instant hiding to remove it immediately. Other exclusions apply immediately.

Enter unwanted words or phrases separated by commas or line breaks. Only the **job title** is checked. For example, `Python, Java, C#` hides *Python Full Stack Developer* and *Backend Engineer (Python / Node.js)*. It keeps *JavaScript Developer* and a *Frontend Engineer* listing that mentions Python only in the description. Clear the field to disable this filter.

## Advanced mode

- **Filters** can hide reposts, duplicates, recruiting agencies, selected employers and previously seen listings. Separate rules apply to the similar jobs below LinkedIn’s recommendation notice.
- **Interface** lets you show technology tags, pay ranges, first appearance, company history and personal labels. Currency conversion uses rates and monthly hours you enter.
- **Profiles** save different rules for different searches. Start with a built-in profile or create your own.
- **Analysis** extracts technologies, experience, languages, compensation, contract details and working hours from the open listing. Expand a row to check its source.

Each tab remembers its mode. Simple filters are independent of advanced profiles. Job Lens tracks openings separately in each mode. Status labels supplied by LinkedIn remain visible to both. The master switch suspends filtering without clearing preferences.

Some rules need the description, which becomes available when you open a job. Parsing is approximate and works best in English. LinkedIn can change its markup or omit information. Check the listing before making a decision.

## Data and privacy

The content script runs on `https://www.linkedin.com/jobs/*`. It processes page content locally without a backend, analytics or automatic applications. It does not change your LinkedIn search settings or delete saved jobs.

Preferences, job IDs, history and notes use LinkedIn’s origin-scoped browser storage. The site can access that storage, and LinkedIn accounts using the same browser profile can share it. Avoid putting sensitive information in labels. Advanced descriptions stay in the tab’s memory until reload or reset.

Clearing advanced history preserves personal marks. A full reset in either mode removes custom profiles, local marks, interview flags and both modes’ histories. It restores built-in defaults across tabs after confirmation.

## Development

The Manifest V3 content scripts load in the order listed in `manifest.json`. Run syntax and logic checks with a recent Node.js release.

```sh
sh tests/check.sh
```

For browser checks, serve a clean copy of the project locally.

```sh
python3 -m http.server 18743 --bind 127.0.0.1
```

Open [the basic fixture](http://127.0.0.1:18743/tests/test.html) and wait for PASS. Run the other HTML fixtures in `tests/` one at a time. The reset fixture loads `reset-peer.html` automatically. Fixtures use synthetic listings and reset Job Lens data on the test origin. Stop the server with Ctrl+C.

Job Lens is an independent project with no affiliation to LinkedIn.
