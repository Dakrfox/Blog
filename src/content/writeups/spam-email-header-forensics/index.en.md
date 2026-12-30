---
title: "Dissecting a Spam Email: A Header Forensics Lab"
date: 2026-12-26
area: security
cover: ./case.png
perspective: defensive
platform: Personal mailbox
difficulty: easy
tools: [Gmail, PowerShell, MXToolbox, AbuseIPDB, VirusTotal, RDAP, Excel, Rust, EML Header Forensics]
attackTechniques: []
attackNote: None. The evidence points to commercial spam, not to an attack.
summary: >-
  I took one ordinary email from my spam folder and traced it header by header.
  It passed SPF, DKIM and DMARC, and it was still spam. This is the workbook I
  used and where each piece of evidence came from.
status: published
followUps:
  - part: 2
    title: "From Workbook to Tool: Building EML Header Forensics in Rust"
    date: 2026-12-29
    areas: [development, security]
    cover: ./tool-findings.png
    anchor: part-2-from-workbook-to-tool
    summary: >-
      I turned the manual workbook into a desktop app that reads an .eml file and
      fills in the evidence. Then I ran it on the same email to see what it got
      right, what it found that I had missed, and what it still can't do.
---

## Objective

I wanted to answer three questions about a single email, using evidence instead of a gut feeling:

1. Who really sent it, and through which servers?
2. What do SPF, DKIM and DMARC prove here, and what do they leave out?
3. Is it phishing, malware, or just spam?

I opened my spam folder and picked an ordinary message: a sales pitch for gym equipment with the subject "Unlock New Opportunities". Then I downloaded the original file and filled in a workbook, one tab per type of evidence.

**The result:** bulk commercial spam, medium-low severity. All three authentication checks passed. I found no attachments and no evidence of credential theft.

> **About the data**
>
> The email arrived in my personal mailbox. The sender's domains and IP address are real, and they are defanged (`[.]`, `hxxp`) so nothing here is clickable. My address and the identifiers unique to this message are removed. The workbook is in Spanish, so each view comes with an explanation in English.

## How I worked

- **Export, don't forward.** Forwarding a message replaces its headers. In Gmail, I used the message menu and chose *Download message* to get the `.eml` file.
- **Hash first.** I calculated the SHA-256 before the analysis and again at the end, to show the file had not changed.
- **Never open the links.** I read the URLs as text in the source.
- **Separate facts from guesses.** Every finding has a confidence level, and hypotheses are labelled as such.
- **Log everything in UTC**, including the queries that failed.

I used Claude as an assistant to fill in part of the workbook and draft the findings. My analysis log records where.

## 1. Case: identify the evidence

<div class="sheet-view" role="region" aria-label="Case tab" tabindex="0">

![Case tab with the case ID, start time, file name, size, SHA-256 hash, subject, email type and final verdict](./case.png)

</div>

**Where it comes from:** the file itself. The size is in its properties, and PowerShell gives the hash:

```powershell
Get-FileHash '.\Unlock New Opportunities.eml' -Algorithm SHA256
```

**What it tells me:** which file I analyzed. The verdict sits at the top of the workbook, but I filled it in last. The `Date` header is recorded too, although the sender writes it, so it is not reliable on its own.

## 2. Route: follow the servers

<div class="sheet-view" role="region" aria-label="Route tab" tabindex="0">

![Route tab with four hops, their servers, original and UTC times, the delay between hops and whether each one can be trusted](./route.png)

</div>

**Where it comes from:** the `Received` headers. Each server adds its own on top, so I read them from the bottom up and converted every time to UTC.

**What it tells me:**

- According to its headers, the message started inside SendCloud, a bulk email platform.
- Google received it from `8[.]219[.]167[.]44`.
- There are **4 hours, 11 minutes and 2 seconds** between those two points.

I only trust the hops written by Google. The sending side wrote the earlier ones, and I can't verify them. The DKIM signature is timestamped one second before delivery, which suggests the message waited inside the platform before it was signed. My hypothesis is a rate-limited sending queue, but a scheduled send would look the same.

## 3. Authentication: what "pass" means

<div class="sheet-view" role="region" aria-label="Authentication tab" tabindex="0">

![Authentication tab showing pass for SPF, DKIM and DMARC, all evaluated on the sending platform domain, and none for ARC](./authentication.png)

</div>

**Where it comes from:** the `Authentication-Results` header, which Google adds on arrival, plus my own DNS queries.

| Check | Question it answers | Result |
|---|---|---|
| SPF | Is this server allowed to send for the domain? | Pass, confirmed through DNS |
| DKIM | Was the message signed by the domain and left unchanged? | Pass, according to Google |
| DMARC | Does the visible `From` domain match SPF or DKIM? | Pass. I confirmed it through SPF |

**What it tells me:** all three checks validated `prod[.]emailmasterhub[.]com`, the sending platform. None of them says anything about the factory that claims to be writing. **A pass confirms the domain, not the intentions of the sender.**

I left my own DKIM verification empty on purpose. I found the public key, but finding a key is not the same as validating the signature.

## 4. Identities: compare every address

<div class="sheet-view" role="region" aria-label="Identities tab" tabindex="0">

![Identities tab comparing each address with the From domain, with Reply-To, Message-ID and List-Unsubscribe marked as different](./identities.png)

</div>

**Where it comes from:** `From`, `Sender`, `Reply-To`, `Return-Path`, `Message-ID` and `List-Unsubscribe`. I compared the domain in each one with the domain in `From`.

**What it tells me:** three different domains are involved.

- `prod[.]emailmasterhub[.]com` sends the message.
- `shuohuifitness[.]com` receives the replies.
- `getter[.]imgloadexample11[.]com` handles the unsubscribe link.

A different `Reply-To` is a warning sign, not proof. Companies that use an external email platform often have one.

## 5. DNS: check the claims

<div class="sheet-view" role="region" aria-label="DNS tab" tabindex="0">

![DNS tab with the TXT, PTR, A and MX records queried, their values and TTL](./dns.png)

</div>

**Where it comes from:** public DNS, queried from PowerShell. These are the main queries, with the domains defanged:

```powershell
Resolve-DnsName prod[.]emailmasterhub[.]com -Type TXT                    # SPF
Resolve-DnsName mail._domainkey[.]prod[.]emailmasterhub[.]com -Type TXT  # DKIM key
Resolve-DnsName _dmarc[.]prod[.]emailmasterhub[.]com -Type TXT           # DMARC
Resolve-DnsName 8[.]219[.]167[.]44 -Type PTR                             # Reverse DNS
```

**What it tells me:** SPF was the most interesting part, because the answer was two levels down:

```text
prod[.]emailmasterhub[.]com
  └─ include: spf[.]sendcloud[.]org
       └─ include: spf2[.]sendcloud[.]org
            └─ ip4: 8[.]219[.]0[.]0/16   ← contains 8[.]219[.]167[.]44
```

The server is authorized, but a `/16` covers 65,536 addresses. That is a very broad permission.

## 6. IPs: look up the reputation

<div class="sheet-view" role="region" aria-label="IPs tab" tabindex="0">

![IPs tab with the address, reverse DNS, ASN, organization, country, AbuseIPDB score and five blocklists](./ips.png)

</div>

**Where it comes from:** the IP address in the `Received` header added by Google. I looked it up in AbuseIPDB for reports and in MXToolbox for blocklists.

**What it tells me:** the address belongs to Alibaba Cloud in Singapore and appeared on **five blocklists** on December 24. AbuseIPDB gave it a score of 0%, even with 100 reports from 25 users.

Those results seem to disagree, so I recorded both. This is a cloud address that several customers may share. It has a history of unwanted email, but that doesn't identify who sent this one.

## 7. Domains: age and role

<div class="sheet-view" role="region" aria-label="Domains tab" tabindex="0">

![Domains tab with five domains, their role in the email, creation date, age in days and registrar](./domains.png)

</div>

**Where it comes from:** every domain found in the headers and the body. Registration dates come from RDAP and a domain registration lookup.

**What it tells me:** none of the domains was created just for this email. The newest was 402 days old and the oldest more than eight years. "Newly registered domain" is a common phishing signal, and it would have missed this message completely.

The body also had a link that did not go where it said:

| | Value |
|---|---|
| Text shown | `hxxps://sxshuohui[.]en[.]alibaba[.]com` |
| Real destination | `hxxp://v5zhui[.]realurl06[.]cc/track/redirects` |

The path suggests click tracking. In VirusTotal, 1 of 93 engines marked the domain as malicious and two marked it as spam. I did not open the link, so its final destination is unverified.

## 8. IOCs: decide what to do with each one

<div class="sheet-view" role="region" aria-label="IOCs tab" tabindex="0">

![IOCs tab with three domains, one IP address and one email address, each with context, source and confidence](./iocs.png)

</div>

**Where it comes from:** the other tabs. An indicator of compromise (IOC) is a value that other people can search for or block.

**What it tells me:** the indicators don't all deserve the same response. I would block or alert on `realurl06[.]cc`, but only monitor the IP address and the sending platform. Blocking shared infrastructure because of one email could also stop legitimate messages.

## Findings

<div class="sheet-view" role="region" aria-label="Findings tab" tabindex="0">

![Findings tab with five confirmed findings, four with high confidence and one with medium confidence](./findings.png)

</div>

1. **Authentication passed, but for the platform.** SPF, DKIM and DMARC say nothing about the `Reply-To` domain.
2. **The link text hides its destination.** It shows Alibaba and points to `realurl06[.]cc`.
3. **There is a tracking pixel.** A 1x1 image with a token in its URL probably tells the sender when the message is opened.
4. **The sending IP is on five blocklists.** This shows history, not guilt.
5. **The message waited more than four hours** before it was delivered.

While writing this page I noticed one more detail: the text says a certificate is "attached", but the file has no attachments.

### Verdict

**Bulk commercial spam, high confidence.** The deceptive link and the tracking are bad practice, but I found no fake login page, no malware and no request for sensitive data. Calling it phishing would go further than the evidence does.

I would delete the message, quarantine or flag the domains, and block remote images.

## Detection

Authentication would not have stopped this email, so I turned three of the findings into a script. It reads an `.eml` file as text and never connects to anything.

```powershell
param([string]$Path)

$raw = Get-Content $Path -Raw -Encoding UTF8

# Naive: keeps the last two labels, so it is wrong for suffixes like co.uk
function Get-BaseDomain([string]$HostName) {
  ($HostName.ToLower().Split('.') | Select-Object -Last 2) -join '.'
}

function Get-HeaderDomain([string]$Name) {
  if ($raw -match "(?mi)^${Name}:.*@([a-z0-9.-]+)") { Get-BaseDomain $Matches[1] }
}

$from    = Get-HeaderDomain 'From'
$replyTo = Get-HeaderDomain 'Reply-To'

$link = '(?is)<a\b[^>]*href="https?://([^/"?:]+)[^"]*"[^>]*>\s*https?://([^/<\s?:]+)'
$mismatched = [regex]::Matches($raw, $link) | Where-Object {
  (Get-BaseDomain $_.Groups[1].Value) -ne (Get-BaseDomain $_.Groups[2].Value)
}

$pixel = $raw -match '(?i)<img\b(?=[^>]*width="1")(?=[^>]*height="1")[^>]*src="https?://'

[pscustomobject]@{
  ReplyToMismatch = [bool]($replyTo -and $replyTo -ne $from)
  LinkMismatch    = [bool]$mismatched
  TrackingPixel   = $pixel
}
```

Against this email, all three signals return `True`. Against a small clean message I wrote as a control, all three return `False`. Two files are a sanity check, not a measurement of accuracy.

**Where it fails:**

- **False positives:** legitimate newsletters use tracking pixels, click tracking and a separate `Reply-To`. I would use these signals to raise a score, never to block on their own.
- **Encoded messages:** if the HTML is in Base64 or quoted-printable, the script can miss the link and the pixel. It would need to decode the body first.
- **Different link text:** a button that says "View catalog" shows no domain, so there is nothing to compare.

## Limits

- I did not follow the link, so I don't know what it leads to.
- I relied on Google's result for DKIM.
- Blocklists reflect the day I checked them, more than three weeks after the email arrived. An earlier lookup had shown six lists instead of five.
- I can't confirm that the company named in the email sent it or approved it.

## What I take from this

The headers told me which servers handled the message. They did not tell me whether to trust it. That answer came from comparing the parts: who sends, who receives the reply, what a link shows and where it really goes.

For a related exercise, triaging phishing alerts, see [my first SOC simulator](/en/writeups/soc-simulator-phishing-triage/).

## Part 2: From workbook to tool

*Added on December 29, 2026.*

Filling in the workbook taught me the method. It also showed me how much of it was copying: reading headers, converting times to UTC, defanging domains, pasting values into cells. A program can do that part, so I built one.

[EML Header Forensics](https://github.com/Dakrfox/EML-Header-Forensics) is a small desktop app written in Rust. It opens an `.eml` file, fills in the same kind of workbook and exports it to CSV or JSON. The rule behind it is simple: **the tool gathers the evidence, and the analyst decides the verdict.**

### What I automated, and what I left out

The app has ten sheets. They are the nine from Part 1 plus an audit log. The color of each cell shows where its value came from:

| Color | Meaning | Example |
|---|---|---|
| Blue | Extracted from the email | SHA-256, hops, SPF result |
| Yellow | Suggested, I have to confirm it | "Same domain as From?" |
| Purple | Needs an online lookup, filled in by hand | Blocklists, domain age |
| Green | My decision | Final verdict |

I wanted that separation on screen because a filled cell looks like a fact. A suggestion should not look the same as something read from the file.

### Security decisions in the code

An email under investigation is untrusted input, so these were requirements from the start:

- **No network.** The app never queries DNS or opens a link. Analyzing a message can't alert its sender.
- **Nothing extra on disk.** The email is processed in memory. The app only writes the export I ask for.
- **Defanged by default.** Domains, IPs, addresses and links are neutralized on screen and in exports.
- **Recipient masked, link parameters removed.** Both can identify the person who received the message.
- **Safe CSV.** A subject such as `=HYPERLINK(...)` could run as a formula in Excel, so those cells are escaped.
- **Skeptical about authentication.** A sender can add a fake `Authentication-Results` header. The app tries to use only the one written by the receiving server.

### The same email, analyzed again

I ran version 0.1.0 on the file from Part 1. The SHA-256 matches the one in my workbook, so both analyses used the same evidence.

<div class="sheet-view" role="region" aria-label="Findings sheet in EML Header Forensics" tabindex="0">

![Findings sheet in the app with four suggested findings, each pointing to its evidence and marked as a hypothesis](./tool-findings.png)

</div>

| Check | By hand | With the tool |
|---|---|---|
| Hops and the 4:11:02 delay | Found | Found |
| SPF, DKIM and DMARC results | Pass | Pass |
| `Reply-To` on another domain | Found | Suggested |
| Link text that hides its destination | Found | Suggested |
| Tracking pixel | Found | Suggested |
| IP address on five blocklists | Found | Not covered, needs a lookup |
| Domains listed | 5 | 7 |
| Verdict | Commercial spam | Left empty on purpose |

It suggested four of my five findings. The fifth depends on blocklists, and the app doesn't go online.

It also listed two domains that my workbook did not:

- `alibaba[.]com`, which appears only as the visible text of the deceptive link. The app notes that it is not the destination.
- `sendcloud[.]net`, the sending platform's own unsubscribe link in the body.

Neither one changes the verdict. They do show how easy it is to skip a value when copying by hand.

<div class="sheet-view" role="region" aria-label="Domains sheet in EML Header Forensics" tabindex="0">

![Domains sheet in the app with seven domains, their role in the email and empty columns for the online lookups](./tool-domains.png)

</div>

### From script to application

The PowerShell script in Part 1 had two weaknesses that I could fix here:

- **Domain suffixes.** The script kept the last two labels, which is wrong for `co.uk`. The app uses the Public Suffix List, embedded so it works offline.
- **Encoded messages.** The script searched the raw text. The app decodes Base64 and quoted-printable first, then looks for links and pixels.

The false positives remain. A newsletter can still have a pixel, click tracking and a separate `Reply-To`. That is why every finding starts as a **hypothesis**, with the sheet and row where I can check it.

The project has 49 automated tests, and all of them pass. They include malformed dates, forged authentication headers and HTML written to avoid detection.

### What it can't do yet

- It is a **test version**. I would not use it as the only source in a real case.
- It shows the DKIM result recorded by the receiver. It does not validate the signature itself.
- It can miss an authentication result or accept one written by a malicious sender, so that sheet needs a manual check.
- Masking is not complete anonymization. In this email, the `Message-ID` and `Return-Path` still held identifiers unique to my copy. I left those sheets out of this page.
- I have compared it with my manual work on one email only. That does not measure its accuracy.

### What changed for me

In Part 1 I learned to read the evidence. In Part 2 I had to write those steps as rules, and that exposed the ones I had been following by instinct. The tool saves me the copying. Deciding whether an email is spam, phishing or legitimate is still my job.

The source code, the specification and the build instructions are [on GitHub](https://github.com/Dakrfox/EML-Header-Forensics).
