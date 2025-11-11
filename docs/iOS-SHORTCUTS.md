# iOS Shortcuts Integration

Guide for using OsmAnder API with iOS Shortcuts to convert calendar locations to map links.

## Overview

iOS Shortcuts can call the OsmAnder API to:
1. Extract location text from a calendar event
2. Convert it to a map link
3. Paste the link back into the calendar or copy to clipboard

## Endpoint

Use the **`/link/short`** endpoint for iOS Shortcuts:
```
https://osmander.example.com/link/short?q=YOUR_LOCATION&provider=osmand
```

This endpoint always returns JSON (easier to parse than plain text).

---

## Quick Setup

### Shortcut #1: Simple Link Generator

**What it does:** Takes text input, returns a map link.

1. Open Shortcuts app
2. Create new Shortcut
3. Add actions:
```
┌─────────────────────────────────────┐
│ Ask for Input                        │
│ Prompt: "Enter location"             │
│ Type: Text                           │
└─────────────────────────────────────┘
         ↓
┌─────────────────────────────────────┐
│ Get Contents of URL                  │
│ URL: https://osmander.example.com    │
│      /link/short                     │
│      ?q=[Provided Input]             │
│      &provider=osmand                │
└─────────────────────────────────────┘
         ↓
┌─────────────────────────────────────┐
│ Get Dictionary Value                 │
│ Key: results                         │
│ Dictionary: [Contents of URL]        │
└─────────────────────────────────────┘
         ↓
┌─────────────────────────────────────┐
│ Get Item from List                   │
│ First Item from [Dictionary Value]   │
└─────────────────────────────────────┘
         ↓
┌─────────────────────────────────────┐
│ Get Dictionary Value                 │
│ Key: link                            │
│ Dictionary: [Item from List]         │
└─────────────────────────────────────┘
         ↓
┌─────────────────────────────────────┐
│ Copy to Clipboard                    │
│ [Dictionary Value]                   │
└─────────────────────────────────────┘
         ↓
┌─────────────────────────────────────┐
│ Show Notification                    │
│ Title: "Map link copied!"            │
│ Body: [Dictionary Value]             │
└─────────────────────────────────────┘
```

**Usage:**
1. Run shortcut
2. Type location (e.g., "Denver Airport")
3. Link copied to clipboard

---

### Shortcut #2: Handle Multiple Results

**What it does:** If location is ambiguous, lets you pick from a list.

1. Open Shortcuts app
2. Create new Shortcut
3. Add actions:
```
┌─────────────────────────────────────┐
│ Ask for Input                        │
│ Prompt: "Enter location"             │
└─────────────────────────────────────┘
         ↓
┌─────────────────────────────────────┐
│ Get Contents of URL                  │
│ URL: https://osmander.example.com    │
│      /link/short                     │
│      ?q=[Provided Input]             │
│      &provider=osmand                │
└─────────────────────────────────────┘
         ↓
┌─────────────────────────────────────┐
│ Get Dictionary Value                 │
│ Key: results                         │
└─────────────────────────────────────┘
         ↓
┌─────────────────────────────────────┐
│ Count                                │
│ Items: [Dictionary Value]            │
└─────────────────────────────────────┘
         ↓
┌─────────────────────────────────────┐
│ If [Count] is greater than 1         │
│   ├─ Choose from List                │
│   │  Prompt: "Multiple locations"    │
│   │  Items: [Dictionary Value]       │
│   │  Display: display_name           │
│   ├─ Get Dictionary Value            │
│   │  Key: link                       │
│   └─ Copy to Clipboard               │
│ Otherwise                            │
│   ├─ Get Item from List              │
│   │  First Item                      │
│   ├─ Get Dictionary Value            │
│   │  Key: link                       │
│   └─ Copy to Clipboard               │
│ End If                               │
└─────────────────────────────────────┘
```

**Usage:**
1. Run shortcut
2. Type "Denver" (ambiguous)
3. Choose from list:
   - Denver International Airport
   - Denver, Colorado, United States
4. Selected link copied to clipboard

---

### Shortcut #3: Calendar Integration

**What it does:** Runs from Share Sheet in Calendar app.

1. Create new Shortcut
2. Enable "Show in Share Sheet"
3. Accept type: "Calendar Events"
4. Add actions:
```
┌─────────────────────────────────────┐
│ Get Details of Calendar Event        │
│ Event: [Shortcut Input]              │
│ Detail: Location                     │
└─────────────────────────────────────┘
         ↓
┌─────────────────────────────────────┐
│ If [Details] has any value           │
│   ├─ Get Contents of URL             │
│   │  URL: https://osmander...        │
│   │       ?q=[Details]                │
│   ├─ [... parse JSON as above ...]   │
│   └─ Copy to Clipboard               │
│ Otherwise                            │
│   └─ Show Alert                      │
│      Title: "No location found"      │
│ End If                               │
└─────────────────────────────────────┘
```

**Usage:**
1. Open Calendar app
2. View event with location
3. Tap Share → Your Shortcut
4. Link copied to clipboard
5. Edit event, paste link into location field

---

## API Response Format

### Single Result
```json
{
  "results": [
    {
      "lat": "39.861656",
      "lon": "-104.673178",
      "display_name": "Denver International Airport, Colorado",
      "link": "https://osmand.net/map?pin=39.861656,-104.673178#17/39.861656/-104.673178"
    }
  ]
}
```

### Multiple Results
```json
{
  "results": [
    {
      "lat": "39.861656",
      "lon": "-104.673178",
      "display_name": "Denver International Airport, Colorado",
      "link": "https://osmand.net/map?pin=39.861656,-104.673178#17/39.861656/-104.673178"
    },
    {
      "lat": "39.758151",
      "lon": "-104.991531",
      "display_name": "Denver, Denver County, Colorado",
      "link": "https://osmand.net/map?pin=39.758151,-104.991531#17/39.758151/-104.991531"
    }
  ]
}
```

---

## Shortcut Parameters

You can customize the API call in your shortcuts:

### Provider
```
?provider=google     → Google Maps links
?provider=osmand     → OsmAnd links (default)
```

### Zoom Level
```
?zoom=15            → Street level
?zoom=10            → City level
```

### Precision
```
?decimals=4         → Lower precision (smaller URLs)
?decimals=8         → Higher precision
```

### Example URL
```
https://osmander.example.com/link/short?q=Denver&provider=google&zoom=12&decimals=5
```

---

## Tips & Tricks

### 1. Add to Home Screen

- Name shortcut "📍 Map Link"
- Add to home screen for quick access

### 2. Siri Integration

- Enable "Show in Share Sheet"
- Say "Hey Siri, run Map Link"

### 3. Automation

Create automation:
- When: Calendar event created
- If: Location contains text
- Do: Run shortcut to generate link

### 4. Multiple Providers

Create two shortcuts:
- "📍 OsmAnd Link" with `provider=osmand`
- "🗺️ Google Link" with `provider=google`

### 5. Error Handling

Add "Get URLs from Input" before API call to handle errors gracefully.

---

## Troubleshooting

### "Could not connect to server"

- Check API is running: `curl https://osmander.example.com/health`
- Verify URL in shortcut is correct
- Check iPhone is online

### "Invalid JSON"

- API may be returning error (400/502)
- Test URL in Safari to see actual response
- Check location text doesn't exceed 400 characters

### No results returned

- Location may be too vague (e.g., "downtown")
- Try more specific text (e.g., "downtown Denver, CO")
- Check `COUNTRYCODES` if results are from wrong country

### Link doesn't open in app

- Install OsmAnd or Google Maps app
- iOS may prompt "Open in [App]?" first time
- Check link format is correct (view in Notes app)

---

## Advanced: Workflow Integration

### With Things/Reminders

1. Get task note containing location
2. Call OsmAnder API
3. Append link to task note

### With Contacts

1. Get contact address
2. Generate map link
3. Add to contact URL field

### With Files

1. Read CSV of addresses
2. Loop through each
3. Generate links
4. Write to new CSV

---

## Privacy Note

- Location queries are sent to your OsmAnder API instance
- API forwards queries to Nominatim (OpenStreetMap)
- No data is stored persistently
- Queries are cached temporarily in memory

---

## Example Shortcuts to Download

> **TODO**: Upload `.shortcut` files to repository

- `OsmAnder-Simple.shortcut` - Basic link generator
- `OsmAnder-Picker.shortcut` - With ambiguity handling
- `OsmAnder-Calendar.shortcut` - Calendar integration
- `OsmAnder-Both.shortcut` - Generates both OsmAnd + Google links