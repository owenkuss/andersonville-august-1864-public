# Historical data and uncertainty

The [register page index](data/register-pages.json) stores the first transcription row for each electronic edition anchor on pages 193 through 286. The import reads markers inside a row’s first cell as the start of that page. A marker between tables applies to the next row. These links point into the electronic text. Check the printed edition separately for possible transcription or pagination errors.

## Two levels of evidence

[data/people.json](data/people.json) holds manually reviewed profiles. Each has a stable slug, name in supported form, birth date or stated age, grade, regiment, company, state of service, capture date and location, arrival and departure, outcome, presence basis, uncertainty note and source keys. A null means unknown in the sources reviewed. Numeric age is computed on August 17 only when the full birth date is available. ISO dates require a known day. Approximate dates stay in prose. Never turn an endpoint at an unspecified time on the 17th into a full-day claim.

| Person | Basis for this scene | Cross-check |
|---|---|---|
| Ransom Augustus Chadwick | Dated diary entry. Age 32 from August 22, 1831. | [Collection inventory](https://storage.googleapis.com/mnhs-finding-aids-public/library/findaids/00882.html) and [transcript, p. 11](https://storage.googleapis.com/mnhs-finding-aids-public/library/findaids/00882/pdfa/00882-000006-2.pdf#page=4). April 20 capture inferred from surrender on the fourth day of April 17–20 siege. |
| John L. Ransom | Dated entry in published account. | [Diary](https://www.gutenberg.org/cache/epub/71609/pg71609-images.html#Page_92), Nov. 22, 1863, March 14 and Aug. 17, 1864, and author signature. Distinguish capture duties from later grade. |
| Robert Hale Kellogg | May 3 to Sept. 10 per testimony. | [NPS curriculum extract, p. 12](https://www.nps.gov/common/uploads/teachers/lessonplans/Mock%20Court%20Roles%20-%20Prosecution%2C%20Defense%2C%20Witnesses.pdf#page=12) and [service summary](https://antietam.aotw.org/officers.php?from=results&officer_id=21386). No company inferred after promotion. |
| Samuel J. Gibson | His August 13 entry identifies Camp Sumter at Andersonville. On the facing page the August 17 entry describes heat, deaths and inadequate food. | [Original diary, image 48](https://www.loc.gov/resource/mss5241.mss5241_01_001_089/?sp=48) and [Library of Congress manuscript specialist's account](https://blogs.loc.gov/loc/2017/05/civil-war-diary-this-hell-upon-earth-of-a-prison/). |
| Wm. B. Rowe and E. P. Sanders | Both named by Ransom on August 15 and 24. | JR, early mess descriptions including Nov. 30, 1863, March and later entries, and retrospective notes around p. 161. Abbreviations retained. |
| Isaac S. Hawkins | Captivity spans the day. Cemetery work makes a location inside the stockade uncertain. His former seat is anonymous. | [NPS biography](https://www.nps.gov/articles/isaac-s-hawkins.htm) and [In Plain Sight, PDF pp. 42–43](https://www.npshistory.com/publications/ande/shs-in-plain-sight.pdf#page=42). Tufts gives March 27, 1864 through February 2, 1865. The biography extends the stay to the March exchange. Both endpoints are left open for review. No photographic identification. |
| Charles E. Smith | His reported May 2 to September 12 stay spans August 17. | [Trial PDF pp. 407–408](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=407). Company K, 4th US Cavalry. The testimony begins on printed page 369. |
| A. G. Blair | An escape interrupts the interval. Return to prison is undated. | [Trial PDF pp. 381–382](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=381). Reported capture details and timing in June need corroboration. No exact dates used. |
| Henry C. Lull | Inferred from May 23 arrival, recollection of August 18 inside and September departure. | [Trial PDF pp. 318–319](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=318) and [NPS witness index](https://www.nps.gov/ande/learn/historyculture/wirztestimonies.htm). The P in the index means prosecution. No rank assigned. |
| John McElroy | Inferred from his August account and subsequent departure for Savannah. | [Memoir](https://www.gutenberg.org/cache/epub/3072/pg3072-images.html), title page and chapters XLV and LI. No exact arrival or departure day assigned. |
| Dorence Atwater | Hospital clerk on parole from June 15. | [NPS biography](https://www.nps.gov/ande/learn/historyculture/dorence_atwater.htm/index.htm). Research only. |
| Frank Maddox | Describes forced labor after about two months inside, with repeated trips in and out into September. | [NPS teaching extract, PDF p. 8](https://www.nps.gov/common/uploads/teachers/lessonplans/Mock%20Court%20Roles%20-%20Prosecution%2C%20Defense%2C%20Witnesses.pdf#page=8) and [Trial PDF p. 214](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=214). Research only. |
| Hugh Gibson | Unresolved. Capture and parole bracket the day, but arrival is missing. | [NPS prisoner index](https://www.nps.gov/civilwar/search-prisoners-andersonville-detail.htm?prisonerId=6487C598-3922-4A89-B783-A23B566175D1&prisonerLocation=A). A separate person from Samuel J. Gibson. |
| John L. Maile | His account dates entry with detachment 55 to May 23, 1864. He remembers illness here in August and refers to a winter at Florence. The transfer date and his location on August 17 remain unresolved. | [Capture, pp. 21–22](https://www.gutenberg.org/cache/epub/39584/pg39584-images.html#Page_21), [Florence, p. 48](https://www.gutenberg.org/cache/epub/39584/pg39584-images.html#Page_48), [entry, p. 55](https://www.gutenberg.org/cache/epub/39584/pg39584-images.html#Page_55), [illness, pp. 103–104](https://www.gutenberg.org/cache/epub/39584/pg39584-images.html#Page_103). |
| Frank E. Hanaford | Excluded. Captured in October 1864. | [NPS prisoner index](https://www.nps.gov/civilwar/search-prisoners-andersonville-detail.htm?prisonerId=46E2AA62-A492-478F-80AF-0F739C5B868C&prisonerLocation=A). |
| Thomas Hall | March 2 through September 8, 1864 by testimony. Temporary duties outside do not locate him on the day. | [Trial of Henry Wirz, September 2, 1865, PDF p. 186](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=186). He identifies himself as a Marine. Rank and regiment remain blank. |
| Henry A. Harman | Early May to September 1864. Returned later in the year. | [Memoir, The National Tribune, June 1893](https://web.cortland.edu/woosterk/harman.html). Use the byline for Troop A, 12th New York Cavalry and the opening paragraphs of the first installment for the first stay. This is a late recollection. |
| Prescott Tracy | Exchanged before the scene. | [U.S. Sanitary Commission account via Humanities Texas](https://www.humanitiestexas.org/news/articles/firsthand-account-private-prescott-tracy-civil-war-pow). The August 16 exchange does not give a departure day from Andersonville. |
| O. S. Belcher | March 8 to September 8, 1864. | [Trial testimony, PDF p. 173](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=173). Initials and cavalry service follow his own testimony. |
| James Clancy | June 16 to November 2, 1864. | [Trial testimony, PDF p. 190](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=190). Identified the 48th New York and explicitly described remaining inside. |
| Jacob D. Brown | Early May to September 9, 1864. | [Trial testimony, PDF p. 117](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=117). April 20 in the opening statement conflicts with his more specific account of reaching the depot on May 3 and waiting overnight. Exact entry left blank. |
| Oliver B. Fairbanks | Inferred. He places his initial confinement between a transfer after Libby and a September observation during his first stay. | [Trial PDF p. 192](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=192). No precise admission or discharge day. |
| Horatio B. Terrell | June 19 to September 17, 1864, first stay. The September exchange failed. | [Trial PDF p. 209](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=209) and [Trial PDF p. 211](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=211). Month and year of departure follow from his account of the meeting two days later. |
| P. Vincent Halley | Hospital register duty outside the stockade from May until September 7. | [Trial PDF p. 197](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=197) and [Trial PDF p. 199](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=199). March 1 or 2 arrival, initial left unexpanded. |
| Edward S. Kellogg | Steward in the hospital from August 6 into 1865. | [Trial PDF p. 199](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=199) and [Trial PDF p. 200](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=200). Separate from Robert Hale Kellogg. |
| Joseph R. Achuff | A mid-August transfer to Charleston could fall on either side of August 17. | [Trial PDF p. 201](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=201). Duration and recalled dates differ. |
| William Henry Jennings | Forced labor, time inside and hospital treatment. Exact whereabouts unresolved. | [Trial PDF p. 225](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=225). |
| D. H. Stearns | July 8 arrival, hospital assignment after one or two days. The heading reads 1866. That year is not relied on here. | [Trial PDF p. 229](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=229). |
| Alexander Kennell | First stay from February 27 to September 7. Later return kept in notes. | [Trial PDF p. 231](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=231). |
| William Willis Scott | Estimated mid-August arrival. No exact date assigned. | [Trial PDF p. 232](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=232). |
| Rufus Mundy | Excluded by January 1865 capture. | [Trial PDF p. 235](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=235). |
| Abner A. Kellogg | May 21 arrival, September hospital admission, November 15 departure. Identified separately from the other Kelloggs. | [Trial PDF p. 236](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=236). |
| Charles T. Williams | March 12 arrival. Inside until August 30. No prison departure inferred from the end of his hospital stay. | [Trial PDF p. 246](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=246). |
| L. S. Pond | June 28 until late September or early October. Sergeant of ninety describes a prison role. The date of departure and formal rank are left open. | [Arrival, p. 195](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=233) and [account of rations, p. 196](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=234). |
| John W. Case | Arrival around August 20 is too imprecise to assign a day. In the stockade until September 17. The park index omits the middle initial. | [Stay and mobility, pp. 205–206](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=243). |
| Sidney Smith | May 23 to the end of September. Do not merge with the Alabama witness Sidney B. Smith. | [Stay, p. 199](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=237) and [August recollection, p. 200](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=238). |
| Thomas H. Horne | July 29 entry. Recalled August through October inside the stockade. Departure unknown. | [Entry, p. 201](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=239) and [conditions, p. 202](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=240). |
| John L. Younker | June 16 to September 12. Worked outside at the cemetery from July 16. | [Service and stay, p. 315](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=353) and [cemetery duty, p. 319](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=357). |
| James P. Stone | February 29 to September 19. Returned from bakery duty to the enclosure on September 1. | [Bakery and stockade, p. 319](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=357). |
| Patrick Bradley | April capture and arrival followed by a stay of five to seven months. Neither endpoint of the stay has an exact date. | [p. 278](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=316). |
| George Conway | He dated his stay from March 17 to September 7. | [p. 323](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=361). |
| George W. Gray | June 10 arrival and attempted escape around the end of August. He later gave October or November as possible departure months. | [p. 397](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=435) and [p. 404](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=442). |
| William Crouse | May 5 capture, May 20 arrival and September 15 departure. He described trips beyond the gate for wood and medicine. His position on August 17 is unknown. | [Stay, p. 217](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=255) and [cross-examination, pp. 218–219](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=256). |
| Patrick Shea | Excluded. Death in March. | [NPS film commentary](https://www.nps.gov/articles/000/using-the-film-andersonville-in-the-classroom.htm). |

Four dated accounts and twenty-five interval inferences support the twenty-nine assignments. Evidence of presence at the prison cannot place anyone at a particular point inside it. These individuals are grouped along the initial lane so a visitor can find and inspect them. This staging implies no encounter. Every other slot is anonymous. A separate population count is never added to the historical count.

## May 23 ration group

Shatzel named four companions and himself in the [May 23 entry, p. 93](https://history.nebraska.gov/wp-content/uploads/2017/12/doc_publications_NH1957Shatzel_CWDiary.pdf#page=14). Note 24 identifies the men from a Vermont roster. The shared key CBCM makes the group searchable without implying a shared location on August 17.

Truman C. Naramore, Dennison C. Badger and John McCune remain unplaced. The roster extract supplies their capture and later outcomes. It gives Naramore’s grade but omits the three units and companies. A common ration group cannot establish them. The extract gives November for Badger’s death at Florence. The [editor’s account on p. 125](https://history.nebraska.gov/wp-content/uploads/2017/12/doc_publications_NH1957Shatzel_CWDiary.pdf#page=50) describes an October 25 entry about Dennis Badger’s death. This needs independent confirmation before assigning an exact date or merging the two name forms.

## Charles B. Chapin

Shatzel lists Chapin among the men drawing rations together on [May 23, p. 93](https://history.nebraska.gov/wp-content/uploads/2017/12/doc_publications_NH1957Shatzel_CWDiary.pdf#page=14). He places Chapin of Company L in his tent on [August 31, pp. 122–123](https://history.nebraska.gov/wp-content/uploads/2017/12/doc_publications_NH1957Shatzel_CWDiary.pdf#page=47). The scan clearly prints L followed by note 66, which points to the roster extract in note 24. This brackets August 17. The diary does not establish a shared tent or illness on the earlier date.

Note 24 supplies the full name, capture, parole and death. His rank on August 17 remains uncertain because the promotion is undated. The [Army Heritage and Education Center bibliography](https://www.armyheritage.org/wp-content/uploads/ref-bibs/civil-war-union-units/Vermont/Vermont%20Cavalry/1st%20Vermont%20Cavalry%20Regiment.pdf#page=2) places Chapin’s letters under the 1st Vermont Cavalry. The model uses an existing anonymous seat about 59 metres down the western lane. The location is illustrative.

## Albert Harry Shatzel

Donald F. Danker edited the diary for *Nebraska History* 38 (1957), pp. 81–126. The [introduction, pp. 83–84](https://history.nebraska.gov/wp-content/uploads/2017/12/doc_publications_NH1957Shatzel_CWDiary.pdf#page=4) identifies Company A, 1st Vermont Cavalry and the May 5 capture. It describes a 21-year-old without giving a birth date. Leave exact age on August 17 open. Compare the [May 22 arrival](https://history.nebraska.gov/wp-content/uploads/2017/12/doc_publications_NH1957Shatzel_CWDiary.pdf#page=13) and [August 17 entry](https://history.nebraska.gov/wp-content/uploads/2017/12/doc_publications_NH1957Shatzel_CWDiary.pdf#page=45). The dated account places him at the prison. His illustrative seat is beside the western lane about 67 metres down from the opening view.

The introduction gives September 12 on p. 83 and September 17 on p. 84. [Shatzel’s own September 12 entry on p. 125](https://history.nebraska.gov/wp-content/uploads/2017/12/doc_publications_NH1957Shatzel_CWDiary.pdf#page=50) describes leaving the stockade that morning. The same page places him at Florence on September 15, so use September 12. The December 11 parole is a separate event. Only factual fields and a summary are included here.

## People behind the photographic evidence

- The [Library of Congress catalog for Riddle’s main-gate photograph](https://www.loc.gov/item/2017650850/) names Sergeant Warren L. Goss of Company H, 2nd Massachusetts Heavy Artillery, as a prisoner who assisted Riddle. The photographer’s movements cannot date the prisoner’s stay or locate him in the enclosure. Independent evidence comes from Warren Lee Goss’s *The Soldier’s Story* (1873). He describes [Company H and the April 20 surrender at Plymouth](https://archive.org/details/soldiersstoryofh00ingoss/page/54/mode/1up), [May 1 arrival](https://archive.org/details/soldiersstoryofh00ingoss/page/71/mode/1up) and [return after a brief escape](https://archive.org/details/soldiersstoryofh00ingoss/page/135/mode/1up). He places himself at the [flood and its aftermath](https://archive.org/details/soldiersstoryofh00ingoss/page/175/mode/1up), mentions late August construction and describes [a September tunnel before his transfer to Charleston](https://archive.org/details/soldiersstoryofh00ingoss/page/180/mode/1up). This sequence supports an interval inference. Neither his movements on the 17th nor an exact departure date are known. His seat about 58 metres along the western lane is illustrative.
- [NPS Document D](https://www.nps.gov/common/uploads/teachers/lessonplans/DBQ%20-%20Conditions%20at%20Andersonville.pdf#page=3) identifies Charles Hopkins and his regiment. The [published memoir and editorial notes](https://www.americanheritage.com/hell-and-survivor?issue=54580) supply his full name, Wilderness capture, May 22 arrival and an undated escape and recapture. The [Medal of Honor Society](https://www.cmohs.org/recipients/charles-f-hopkins) supplies the birth date and company. Its rank is tied to 1862. The date of his later capture and his location on August 17 remain open.

## Checking witness details

Three additional witnesses remain outside the walk. The [park witness index](https://www.nps.gov/ande/learn/historyculture/wirztestimonies.htm) supplies the unit for Brown and the printed page ranges. The links below open the scans.

- [Thomas C. Alcoke, pp. 66–69](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=104) gives inconsistent estimates of confinement and escape. Preserve his place of capture as testimony and leave the dates blank.
- [Samuel D. Brown, pp. 77–78](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=115) distinguishes arrival at Andersonville on May 4 from admission inside the next morning. July recollections and a December return home do not establish his location on August 17.
- [Joseph Adler, pp. 181–182](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=219) places the end of hospital service roughly three to four weeks before September 8. That range straddles August 17. His approximate arrival stays in prose.


The [National Park Service account of Black prisoners](https://www.nps.gov/ande/learn/african_americans.htm) supplies the ranks of Frank Maddox and William Henry Jennings. Maddox’s testimony on printed page 176 gives the shorter unit designation. The park expands it and records the variant Mardix. The Jennings heading on printed page 187 supplies the name used here. The park also gives a parenthetical C. Neither variant creates another profile. Both men described forced labor. Their exact locations on August 17 remain unresolved.

For Samuel J. Gibson the [Library of Congress biography](https://www.loc.gov/exhibits/civil-war-in-america/biographies/samuel-j-gibson.html) gives 1832, while its [diary essay](https://blogs.loc.gov/loc/2017/05/civil-war-diary-this-hell-upon-earth-of-a-prison/) gives 1833. We leave age and birth blank. The essay places Gibson in Florence by October 30 and describes embarkation at Charleston on December 16. The [September 11 entry](https://www.loc.gov/resource/mss5241.mss5241_01_001_089/?sp=52) recalls orders near sundown after the previous day’s entry, departure by boxcar after dark and arrival in Macon about 2 a.m. The sequence suggests the night of September 10–11. The departure field stays blank because the evening is inferred.

The [park’s trial witness index](https://www.nps.gov/ande/learn/historyculture/wirztestimonies.htm) gives printed pages. PDF links below count the 38 preceding pages in the Library of Congress file. The [2020 NPS study, PDF page 42](https://www.npshistory.com/publications/ande/shs-in-plain-sight.pdf#page=42) discusses the soldiers’ backgrounds and record gaps.

| Profile | Evidence and limits |
|---|---|
| John Fisher | [Trial PDF pages 317–318](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=317). Captured February 20, 1864. May arrival has no day. The work detail testimony gives no August 17 location. The park identifies the unit. Delaware was his place of origin, so state of service stays blank. |
| Lewis Dyer | [Trial PDF pages 446–447](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=446). He estimated late July, gave February 2 as the end of his stay and described a longer duration than those dates allow. The trial lists the 12th USCT, the park webpage gives no unit and the study suggests a connection to the 35th. No unit assigned. |
| Archibald Bogle | [Trial PDF pages 364–365](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=364). The printed heading and letter use Boyle. The park identifies Bogle. The 12th USCT in testimony and [the 35th’s earlier designation](https://www.nps.gov/civilwar/search-battle-units-detail.htm?battleUnitCode=UUS0035RI00C) may reflect different periods of service. November 18 in the testimony and November 28 on the letter require review. Hospital transfer in June. |

## Documented name variants

The [1873 title page](https://archive.org/details/soldiersstoryofh00ingoss) gives Warren Lee Goss in full. The abbreviated Library of Congress reading remains the display name. Either reading opens the same biography.

`data/name-variants.json` and the SQLite table `name_variant` link an alternate reading to a single existing record and one of its citations. Frank Mardix appears in the [NPS study on PDF page 42](https://www.npshistory.com/publications/ande/shs-in-plain-sight.pdf#page=42). The same page names William Henry Jennings in the text and uses William C. Jennings in note 78. The [trial heading on PDF page 364](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=364) prints Archibald Boyle. These spellings support profile searches only. Printed lists keep their own wording. Botton and Bolton remain separate until the possible duplicate is resolved.

## Trial index

`data/trial.tsv` preserves 158 rows in the [National Park Service witness table](https://www.nps.gov/ande/learn/historyculture/wirztestimonies.htm), updated May 8, 2019. This is a finding aid. It includes repeated appearances, officials and closing material. It creates no profiles or placements. The importer numbers the rows after the header, removes markup, decodes the ampersand and collapses whitespace. To reproduce the extract from saved source HTML, run `node scripts/trial.js --import .cache/wirz-index.html`. Review the diff before accepting any changes.

The SQLite table `trial_profile` links a reviewed index row to `person.id` through `profile`. Unreviewed rows stay unlinked, even when their names resemble a profile. The database build compares every link and every unlinked row with the reviewed map before committing.

The SQLite table `trial_index` preserves the source range in `printed_pages` and the lookup range in `navigation`. Printed page 1 is PDF page 39. A reference opens the first page of each listed span. Two out-of-sequence entries use starts checked directly against headings. Row 88 lists 323–345 for A. G. Blair, who starts on [343](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=381). Row 97 lists 36–371 for Charles E. Smith, whose heading is on [369](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=407). Other ranges follow the index and can include unrelated text. They have not all been verified.

Charles E. Tibbles reported arriving on March 28 and escaping September 7 or 8 ([p. 294](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=332)). He described burial duty from June 23 until that escape and a return to the stockade ([p. 298](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=336)). John H. Goldsmith, whose testimony begins on that same page, arrived on October 11. Neither account supports an assignment inside the stockade on August 17.

Robert Tate gave his prison dates on [p. 388](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=426) and described an outside cookhouse detail on [p. 390](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=428). Samuel J. M. Andrews described the hospital move and his stay there on [p. 390](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=428) and [p. 391](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=429). Neither account settles a location inside on August 17. William B. Francis dated his arrival to August 20 on [p. 391](https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf#page=429).

## Escape records

The 32 profiles citing NE are keyed to the table in [Successful Escapes From Andersonville](https://www.nps.gov/ande/learn/historyculture/escapefromandersonville.htm), published by the National Park Service, last updated November 29, 2022. NPS cites National Archives Record Group 249, M1878. These are transcribed facts from the NPS table. We have not checked the original returns. Row numbers start at James Benson and exclude the column heading.

- Each record retains the listed name and unit. We converted ordinal typography and recorded a state where the unit names it. No state is assigned to Purnell's Legion or the US Cavalry.
- The table combines two event types in one date column. We took the earlier date as departure where the table gives an escape followed by a distinct report, or the text explicitly identifies the escape. All 17 such dates use ISO format. Standalone ambiguous dates remain in the note. A report alone cannot date departure. Missing years in reports remain missing.
- Adam Head's return in August followed a July escape. The remaining 31 records lack arrival evidence. No record here qualifies for the scene.
- John Botton and John Bolton share a date and unit number, with conflicting branches. They remain two flagged source records pending review. Profile totals count records, without asserting a distinct identity for every profile.

## Register import

[data/register.tsv](data/register.tsv) contains **12,416 source rows**, not a count of confirmed unique prisoners. The basis is John L. Ransom, *Andersonville Diary*, Auburn, NY, 1881, [List of the Dead](https://www.gutenberg.org/cache/epub/71609/pg71609-images.html#LIST_OF_THE_DEAD), [catalog record and US public-domain status](https://www.gutenberg.org/ebooks/71609). Use these factual extractions with attribution. We distribute no ebook, scans or collection branding. [Electronic edition terms](https://www.gutenberg.org/policy/license.html). Check applicable local rights for other material or jurisdictions.

The script selects headings and rows from Alabama through Miscellaneous. The separate execution list and subsequent appendices fall outside this import. It strips markup, pagination in brackets and extra whitespace. It preserves spelling, grade fragments, abbreviations, ditto marks, raw dates and blank year cells. It pads two unit fields for the 99 Navy rows, leaving vessel information in the printed name. A dash for Everett's missing grave becomes empty. Rows have local sequence keys for this edition only. Do not expand initials, forward-fill fields or rely on a grave number as a person ID. There are 561 repeated grave numbers and 583 rows beyond their first occurrences. No automatic merges. Some names may be duplicated, misread, civilian or unidentifiable. Death after August 17 alone cannot establish presence then.

## Rebuild in PowerShell

Run from the repository with Node 24. The first two commands are only needed to refresh the transcription.

```powershell
New-Item -ItemType Directory -Force .cache
curl.exe -fsSL https://www.gutenberg.org/cache/epub/71609/pg71609-images.html -o .cache/ransom.html
Get-FileHash .cache/ransom.html
node scripts/register.js
git diff -- data/register.tsv
node scripts/data.js
node scripts/database.js
```

Input SHA-256 at import was `1F6F562972ABE3102C98BB0869C2C12BF88C70D3B4604A0120332DA0BC95AD32`. The electronic edition may change. Check any differences before accepting new row numbers. The optional SQLite builder refreshes only generated tables in `.cache/andersonville.sqlite`. Keep edits in source files. Node may print an experimental SQLite warning. Tables are person, source, evidence and register. Views are eligible and conflicts. The browser reads only profiles and citations.

## Adding evidence

See the [lookup instructions and draft request](PRISONER_RESEARCH.md) for the museum and public index. Of 95 reviewed profile records, 43 have insufficient date evidence and seven are excluded by dates. The sixteen profiles marked `detail` describe hospital or work assignments that make a position inside on August 17 uncertain.

[Park guidance](https://www.nps.gov/ande/learn/historyculture/documenting_union_pows.htm) identifies the museum-only database, the Atwater list, incomplete files and possible transcription errors. [NARA RG 249](https://www.archives.gov/research/guide-fed-records/groups/249.html) describes registers, rolls and federal prisoner material. These are research leads. No NPS museum database was copied.

Match spelling variants to service, company, dates, capture event and original records. Store conflicting readings separately until resolved and document any merge. Use a new permanent ID and cite every claim. Mark unresolved presence as `unknown`, contradicted presence as `excluded`, same-day journal evidence as `entry` and reviewed bracketing evidence as `interval`. Append to the profiles array to preserve existing staged positions. Review the expected eligible count in tests, run validation and rebuild. The tests catch structural and date errors. They cannot authenticate a name.

## Atwater comparison

[The 1866 Atwater list](https://www.loc.gov/item/01003304/) was printed by the Tribune Association in New York. Credit goes to the Library of Congress. The catalog identifies this book as public domain. [data/atwater.tsv](data/atwater.tsv) is a partial index of the Library's machine transcription. It contains 10,707 readings from scans 17 through 90. Scan numbers count front matter. Line numbers start at 1 within each page's fulltext field, including blank lines.

The extractor accepts single lines with a leading one-to-five-digit grave number, punctuation, a text field and a recognizable death marker. It keeps the entry together to avoid treating rank or unit fragments as names. It copies a month-like word and one or two digits when present and omits the medical text after the date. Abbreviations, impossible dates, missing digits and apparent spelling errors can survive. No year, state, date repair or unique identity is inferred. Broken lines and unrecognized formats are skipped. Compare the page image before using any reading.

Exact grave strings connect the lists for research. Among 11,832 distinct nonempty Ransom numbers, 8,266 occur once in each extraction, 1,128 occur in both with a repeat in at least one, and 2,438 have no indexed Atwater reading. Even a unique pairing can contain different names. The lists may share underlying records. Neither publication establishes who stood inside the enclosure on August 17.

### Repeat the extraction

From the project root in PowerShell, with the ignored .cache folder present, download the [page-indexed text](https://tile.loc.gov/storage-services/public/gdcmassbookdig/listofunionsoldi01atwa/listofunionsoldi01atwa.text.json) and run the comparison.

```powershell
curl.exe -fsSL https://tile.loc.gov/storage-services/public/gdcmassbookdig/listofunionsoldi01atwa/listofunionsoldi01atwa.text.json -o .cache/atwater.json
node scripts/atwater.js --check
node scripts/database.js
node scripts/search.js "#3664"
```

Running the extractor without `--check` replaces the tracked index. Review differences in the Library's OCR before accepting a refresh. SQLite stores the original register and `atwater_ocr` separately. The view `shared_grave_readings` includes every combination on a shared number, so its row count exceeds the number of shared numbers.

## Citation integrity

The SQLite build checks source IDs, titles and URLs for each biography against the reviewed files before committing. This detects assignment and page-link errors introduced during import. The check cannot establish whether the original transcription or interpretation was accurate.

The browser, command-line search, build and database importer use `checkedList` to check each register against its expected column order, row count and source coordinates. A new transcription edition requires updating those expectations alongside the data.
