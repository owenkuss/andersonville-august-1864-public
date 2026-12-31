# Finding Andersonville prisoners for August 17, 1864

## Compare burial lists

Open [shared numbers with repeated readings](https://owenkuss.github.io/andersonville-august-1864-public/records.html#scope=compare&group=multiple) to compare both transcriptions. There are 1,128 shared numbers with repeated readings and 8,266 with one line in each. Another 2,438 numbers appear in Ransom alone and 332 in the indexed Atwater text alone. These counts describe the available readings. They cannot tell us how many individuals are missing. Search by either spelling to retain all readings for a number. Choose the number to compare the entries or follow a row or scan link to see its neighbors.

## Download the published records

[Download the SQLite database](https://owenkuss.github.io/andersonville-august-1864-public/andersonville.sqlite) or choose **Download all records** in Prisoner records. The file includes the reviewed biographies, source links, name variants, both burial transcriptions and the full trial index. It covers the material published here. The park holds additional research files.

Open the file in a SQLite reader. Check the release in `release_info`. The `eligible` view lists the profiles used in the walk. Join `person.id` to `evidence.profile` and `evidence.citation` to `source.id` to read the citations. The table `trial_context` explains rows with no linked prisoner profile.

To find grave numbers with more than one reading in either list, run

```sql
SELECT grave, ransom_rows, atwater_lines
FROM grave_counts
WHERE ransom_rows > 1 OR atwater_lines > 1
ORDER BY CAST(grave AS INTEGER)
```

Counts refer to transcribed rows. A shared number cannot establish a shared identity. Unnumbered entries remain in the original tables.

## Check an August entry in the walk

In **Prisoner records**, choose **Ransom by August day** and leave the search field empty to browse a day. For an example, select August 17 and search for **Frisbie**. The row for Levi Frisbie has no explicit year. Open [page 194](https://www.gutenberg.org/cache/epub/71609/pg71609-images.html#Page_194) to inspect the transcription and select **#5913** to compare readings under that number. A shared number alone cannot identify a person.

For an entry without a grave number, choose August 30 and search for **Everett**. Use **View row 12291 in context** to see the surrounding entries, then bookmark that address. The row number belongs to the local transcription. The source link opens [page 285](https://www.gutenberg.org/cache/epub/71609/pg71609-images.html#Page_285).

Start with a name and unit, or ask the park about an existing extract. For the reconstruction, the key question is whether the man was held at Andersonville **on August 17**. A name in a prison index answers a broader question.

## Search in a browser

Select **Biographies by unit**, choose **1st Vermont Cavalry** and leave the name blank to compare the two reviewed biographies. Choose **Unit unknown** to see missing unit information. Each group reflects the unit wording in this collection and does not represent a complete roster. Open a biography from another search and use **Compare biographies** to see other profiles with the same unit label.

Try **Smith** in **All records**. When several sources match, Tab to **Jump to**, then press Enter on **Ransom** or **Atwater** to move to that heading. Use **Show 25 more** to continue from the first new row. Select a grave number to compare readings. Back restores the expanded list and returns focus to that grave. A shared search link opens the first group of results.

Open **Prisoner records** on the title screen. Use **Search in** to restrict a search to the people in the walk or the NPS escape table. Clear the name to browse that group. Choose **All records** for both burial lists and all profiles. Type a name in either order or enter a grave number prefixed with #. Reset returns to all records. The example buttons search all records except in the Wirz trial index, where they use the trial filter. Select a biography to inspect its evidence, or select a grave to compare all readings for that number. On an Atwater result, select **View line in context** to see up to two indexed readings on each side from the same scan. [Scan 17, OCR line 43](https://owenkuss.github.io/andersonville-august-1864-public/records.html#ocr=17-43) is an example. The machine text skips lines and may misread names, dates or grave numbers. Use **Open scan** to check the Library of Congress image in a new tab. The search runs locally and needs no account. Source links require an internet connection.

In a named figure’s inspection panel, choose **Open biography in Prisoner records**. The new tab opens the exact profile, with its evidence and sources. Search the prefilled name to look for possible matches in both burial lists. A similar name does not establish a match. Use **Link to this biography** to bookmark a single profile. Back and Forward revisit previous searches, including the filter and grave number. The URL fragment contains the search, so anyone with the link or access to your browser history can read it.

Under **Evidence for August 17, 1864**, select **Dated entries** for the four same-day accounts. For [Samuel J. Gibson](https://www.loc.gov/resource/mss5241.mss5241_01_001_089/?sp=48), read the place name at the top left on August 13 and the entry for Wednesday the 17th halfway down the right page. Use **Presence inferred** for stays that span the date. Try **Chapin** to compare two entries in another prisoner’s diary. Hospital and work assignments, unresolved dates and records excluded by dates have separate filters. Try the surname **Kellogg** in each group.

Choose **May 23 ration group** to see all five men named together by Shatzel. Compare their August evidence labels. On an individual biography, **Compare all five men** opens the group. Search **Badger** within this group to examine conflicting dates.

Choose **Ransom by section** to browse any of the 30 headings printed in the register. Leave the query blank to see a whole section, or narrow it by name or grave. Selecting a grave restores the full comparison. Section labels are transcribed groupings and cannot be used to infer a person's residence.

If a list is unavailable, you can still read the biographies and search the other list. A missing source leaves the comparison incomplete. **Retry missing lists** keeps your current query and requests only the unavailable files.

Try **Adam Head** for an example from [the park’s escape table](https://www.nps.gov/ande/learn/historyculture/escapefromandersonville.htm). He reported to Union lines in August after escaping in July. For another case, search **Halfhill**. A later escape alone leaves his arrival unresolved. All 32 table rows are searchable. [See how dates and possible duplicates are handled](DATA_PROVENANCE.md#escape-records).

## Check the offline records

From the project folder run `node scripts/search.js Gibson`, `node scripts/search.js Barton Alabama` or `node scripts/search.js "#3664"`. The optional second argument filters by state or section. Quote names or states with spaces. Search ignores case, punctuation and spacing for a continuous match. Full words can appear in a different order, including with an intervening middle initial. Try `node scripts/search.js "John Baty"` for the entry printed as Baty John. No spelling correction or initial expansion is applied. OCR entries can include unit text, so inspect the source before drawing conclusions.

The first results are reviewed profiles with sources. The table below them comes from the printed mortality register. The readings column counts every row for the same grave number across all sections. Zero means the number is absent. If the count exceeds one, check all readings with the quoted grave number. The year, date, unit and ditto marks stay as transcribed. These results are leads for checking against government records.

The Atwater table searches [Library of Congress OCR](https://www.loc.gov/item/01003304/) and includes readings with the same grave numbers as the Ransom results, even when the names differ. With a section filter, only those number links are shown from Atwater. Follow the scan links and check the names, units and dates by eye. [How the comparison works](DATA_PROVENANCE.md#atwater-comparison).

The [NBER Andersonville sample](https://www.nber.org/research/data/union-army-data-andersonville) is a separate research lead covering 1,000 survivors. Its downloads are subject to a data use agreement. No files from that sample are included here.

Try **Mardix**, **Archibald Boyle** or **William C. Jennings** to find a reviewed biography under a different source spelling. Select the name in the open biography to see the source. The trial index and burial lists search the actual text of each list, so search their variant spellings separately.

## Search the Wirz trial

On the records page choose **Wirz trial index**. Search a name, a unit as printed, or a printed page without #. Try **233** to compare overlapping references. Choose a page range to open the scan in a new tab. A search by name under **All records** includes trial matches in a separate section. A numerical page search requires the trial filter. You can bookmark a search from the address bar.

To compare index spellings with biographies offline, run `node scripts/database.js`, open `.cache/andersonville.sqlite` in a SQLite reader and run this query. The left joins retain both Sidney Smith entries, including the unlinked one. An empty biography column means this project has no reviewed match for that row.

```sql
SELECT t.row_number, t.printed_name, t.unit, t.printed_pages,
       p.name AS biography, p.regiment, p.basis, p.note
FROM trial_index t
LEFT JOIN trial_profile l USING (row_number)
LEFT JOIN person p ON p.id = l.profile
WHERE t.printed_name LIKE 'Smith, Sidney%'
ORDER BY t.row_number
```

The 158 references include 86 appearances linked to 84 biographies. Robert H. Kellogg and W. W. Crandall each appear twice. **Other references** explains why 72 rows have no prisoner profile, including 57 listed as Confederate. That label follows the index. It cannot establish a person’s full service history. The range for row 11 includes separate testimony by Martin E. Hogan, linked independently on that row. The profile’s **Witness index** link opens the exact NPS row with up to two neighbors on each side. Choose **View row … in context** on any trial result to bookmark that appearance, including entries without a biography. For example, compare [row 50](https://owenkuss.github.io/andersonville-august-1864-public/records.html#trialRow=50) with [row 93](https://owenkuss.github.io/andersonville-august-1864-public/records.html#trialRow=93). Compare the original scan whenever the sources disagree. For example, the park index lists a New York unit for Charles T. Williams, while the testimony identifies a New Jersey unit.

Use `node scripts/trial.js --row 50` to check the exact index entry, linked profile ID and basis for August 17. Compare `--row 93` to see an entry without a reviewed match. A number without `--row` searches printed pages. A missing link says nothing about whether a person was imprisoned.

Use `node scripts/trial.js "Robert Kellogg"` to find repeated appearances, `node scripts/trial.js "12th USCT"` for a unit or `node scripts/trial.js 233` for a printed page. Open the resulting links to review the Library of Congress scan. P and D identify prosecution and defense. U and C refer to Union and Confederate affiliations. A blank or dash carries no assignment. The [park index](https://www.nps.gov/ande/learn/historyculture/wirztestimonies.htm) also includes guards, officials, civilians and material at the end of the proceedings. Check the witness heading, then read the testimony for actual dates and places.

## Look up one person

1. Open the [National Park Service prisoner search](https://www.nps.gov/civilwar/search-prisoners.htm). Search by surname. Check that the result is for Andersonville. Try initials and spelling variants separately. The [Civil War Soldiers and Sailors System](https://www.nps.gov/civilwar/soldiers-and-sailors-database.htm) is a legacy index. A missing result is inconclusive.
2. Save the detail link. Copy the spelling as printed, aliases, state, regiment, company, rank, dates, place of capture, prison location and outcome. Separate capture, arrival, transfer, parole, exchange and death. Leave missing fields blank. Compare [Hugh Gibson](https://www.nps.gov/civilwar/search-prisoners-andersonville-detail.htm?prisonerId=6487C598-3922-4A89-B783-A23B566175D1&prisonerLocation=A) with [Frank E. Hanaford](https://www.nps.gov/civilwar/search-prisoners-andersonville-detail.htm?prisonerId=46E2AA62-A492-478F-80AF-0F739C5B868C&prisonerLocation=A). Gibson lacks an arrival date. Hanaford's October capture rules out August.
3. Request a museum lookup. The [park's research guidance](https://www.nps.gov/ande/learn/historyculture/documenting_union_pows.htm) describes more than 42,000 confirmed or possible names in a database accessible in the National Prisoner of War Museum lobby. Staff can check names remotely. On the [park contact page](https://www.nps.gov/ande/contacts.htm), follow **by email** in the paragraph for prisoner researchers. The park phone is **229-924-0343**. For postal requests use Andersonville National Historic Site, 496 Cemetery Road, Andersonville, GA 31711.
4. Ask for the underlying evidence and a citation. Look for dated diary entries, an Andersonville admission or transfer roll, hospital registers or the prisoner-of-war memorandum in a compiled military service record. Check the [National Archives guide to Record Group 249](https://www.archives.gov/research/guide-fed-records/groups/249.html) and the [Library of Congress copy of Atwater's death list](https://www.loc.gov/item/01003304/). Burial lists miss survivors and a later death alone cannot establish arrival. Arrange [park library access](https://www.nps.gov/ande/learn/historyculture/researchlibrary.htm) in advance for on-site work.

## Copyable request to the park

**Subject — Andersonville prisoner records for August 17, 1864**

Dear Andersonville National Historic Site research staff,

I am developing a free educational reconstruction of Camp Sumter on August 17, 1864. I would like to identify prisoners whose presence can be supported by records, including men who survived.

Is there an existing public or shareable electronic extract of the prisoner database, preferably CSV or TSV, or a collection of digitized rolls you recommend? A subset covering August 1864 would be particularly helpful. I am interested in record identifiers, names and spelling variants, unit, rank, capture and arrival dates, transfers, departures, deaths, outcomes, confidence flags and source references where available. A field guide and the date of the extract would help me interpret the information.

Please let me know which fields can be cited or redistributed in a public GitHub repository and an educational website, and what credit you require. I am seeking historical records only. Please omit private donor or descendant information and restricted material.

If an extract is unavailable, could you check Hugh Gibson, Company I, 114th Illinois Infantry, captured June 10, 1864, and John L. Maile, Company F, 8th Michigan Infantry, captured May 6, 1864? Maile recalled entering with detachment 55 on May 23. Can you confirm that entry, identify the date he left and locate any records of either man at Andersonville on August 17?

Thank you for your help.

[Your name]

## When a reply arrives

Keep the original reply and any unreviewed files outside the repository. Record the date, collection, custodian, terms of use and field definitions. Preserve each original row and maintain separate notes for conflicting spellings and dates. Never merge solely by name or grave number.

Only add reviewed facts cleared for reuse to [people.json](data/people.json) and [sources.json](data/sources.json). Follow the [evidence categories](DATA_PROVENANCE.md#adding-evidence). A source confirming presence in the prison system does not identify a person's appearance, exact position inside the enclosure or work assignment that day.

## Screen a park extract locally

The repository includes no bulk park extract. The following headings belong to this tool. Confirm the meaning of each source field with the custodian before mapping it.

1. Keep the original outside the project. Prepare a working copy in UTF-8 CSV or TSV, with one row for each documented stay at Andersonville. Keep identifiers as text, including leading zeros.
2. Use the headings `id,name,arrival,departure,capture,death`. The first four headings are required. Column order does not matter. Extra columns are ignored. Give each record its original reference ID and a name as recorded. Leave unknown dates empty. Only use exact calendar dates in `YYYY-MM-DD` format. Keep approximate dates and conflicting readings in the original research notes.
3. Use arrival at and departure from Andersonville for the same stay. A transfer to a nearby hospital, release from another prison, parole elsewhere or date of death has a separate meaning. Preserve the source's actual capture and death dates when available.
4. From the project directory in PowerShell, substitute your local paths and run the following command. Use a new output filename to preserve earlier results.

```powershell
node scripts/screen.js "C:\Research\stays.csv" | Out-File -FilePath "C:\Research\review.json" -Encoding utf8 -NoClobber
```

This local tool sends no requests and writes no project files. The report includes source IDs, line numbers and flags. Keep it with the private research files. A repeated ID flags every occurrence, including possible return visits. Each row retains its own reading.

Add `--compare` after the filename to check complete names against reviewed biographies and documented variants.

```powershell
node scripts/screen.js "C:\Research\stays.csv" --compare | Out-File -FilePath "C:\Research\comparison.json" -Encoding utf8 -NoClobber
```

Each `candidates` entry gives a profile ID and the citation key if a variant matched. The comparison accepts a different word order and ignores case and punctuation. It requires all the words from a single reading, including any initials. It cannot establish identity. Check company, regiment and competing records by hand. The lists `same`, `different` and `additional` refer to capture, arrival and departure dates in the extract that agree, disagree or could fill a blank. Missing or invalid dates are skipped. Read the row status before using any date. No name, note or supplied date is copied to the report. The tool never changes the biographies.

| Result | How to review it |
|---|---|
| `spans` | Arrival precedes August 17 and departure follows it. Check transfers, hospital work, escape, return and other evidence before drawing conclusions. |
| `boundary` | A known event falls on the reference date. Its timing needs review. |
| `outside` | A known date rules out this stay. Check for a different stay under the same ID. |
| `incomplete` | The dates leave the question open. Capture before the date and death afterward cannot establish presence. |
| `invalidDate` or `conflict` | Check the source for imprecise or impossible dates, or events out of sequence. |

Only reviewed evidence can change a profile or a place in the walk. For example, Frank Maddox's dates span the day, but his account of forced labor leaves his precise location uncertain.
