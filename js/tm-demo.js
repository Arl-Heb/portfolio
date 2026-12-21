// ~~~ Trade Me Listing Checker demo (Trade Me case study) ~~~
// the checker's free rules, running in the page on whatever listing you type.
// the rules below are rules/patterns.js from the project, copied as they are,
// so the demo gives the same findings as the real app. the AI second opinion
// isn't here: it needs a paid API key, which has to stay on a server.
// app.js fetches this file and css/tm-demo.css when the demo is near the
// screen, then calls tmDemo(box). if they fail to load, the box keeps its note
(function () {
  // ~~~ rules/patterns.js, from the project ~~~

  // each rule below is a plain function: (listing) -> result or null. `null` means
  // the rule found nothing, a result is always { id, severity, message, evidence }
  // where severity is 'medium' or 'high'. `evidence` is a list of the exact things
  // in the listing that tripped the rule, { field, match, context? }, kept separate
  // from `message` so the UI can show what was observed apart from what it might mean. to add a new rule, write a function in that
  // shape and add it to the `rules` array near the bottom of this file, runChecks
  // and the route handler don't need to know anything changed.

  // listing fields come straight from req.body, so treat them as untrusted input.
  // anything that isn't actually a string gets treated as blank rather than crashing
  // the rule on a bad .toLowerCase() call.
  function toText(value) {
    return typeof value === 'string' ? value : '';
  }

  // same idea as toText but for numbers. Number('') is 0 in JS, which would make a
  // blank field look like a real zero, so blank/missing values need to bail out first.
  function toNumber(value) {
    if (value === null || value === undefined || value === '') return null;
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  }

  // phrases sellers use to technically disclose a knockoff while still catching your eye
  // with branded-looking photos and titles. "generic" in the title is the classic version
  // of this, it's a single word that gets a seller off the hook for a misleading listing.
  const HEDGE_PHRASES = [
    'generic',
    'replica',
    'unbranded',
    'no branding',
    'compatible with',
    'compatible for',
    'inspired by',
    'in the style of',
    'style of',
    'similar to',
  ];

  // the evidence for a rule should be the listing's own words, not our lowercased
  // copy of them, so this finds the phrase in the original text and returns it
  // with a little surrounding context. bounded slices only, nothing user-controlled
  // ends up inside a regex
  const CONTEXT_CHARS = 40;

  function excerptAround(text, phrase) {
    const source = toText(text);
    const index = source.toLowerCase().indexOf(phrase.toLowerCase());
    if (index === -1) return { match: phrase };

    const match = source.slice(index, index + phrase.length);
    const start = Math.max(0, index - CONTEXT_CHARS);
    const end = Math.min(source.length, index + phrase.length + CONTEXT_CHARS);
    const before = source.slice(start, index).replace(/\s+/g, ' ');
    const after = source.slice(index + phrase.length, end).replace(/\s+/g, ' ');
    const context = `${start > 0 ? '…' : ''}${before}${match}${after}${end < source.length ? '…' : ''}`;

    return { match, context };
  }

  function evidenceFor(field, text, phrases) {
    return phrases.map((phrase) => ({ field, ...excerptAround(text, phrase) }));
  }

  function findHedgePhrases(text) {
    const lower = toText(text).toLowerCase();
    return HEDGE_PHRASES.filter((phrase) => lower.includes(phrase));
  }

  function checkHedgeLanguage(listing) {
    const titleHits = findHedgePhrases(listing.title);
    const descriptionHits = findHedgePhrases(listing.description);

    if (titleHits.length === 0 && descriptionHits.length === 0) return null;

    // a hedge word sitting in the title is the bigger tell, since that's what the seller
    // is relying on to say the listing was "disclosed" if a buyer complains later
    const severity = titleHits.length > 0 ? 'high' : 'medium';
    const foundIn = titleHits.length > 0 ? titleHits : descriptionHits;
    const location = titleHits.length > 0 ? 'title' : 'description';

    return {
      id: 'hedge-language',
      severity,
      message: `${location} contains hedging language ("${foundIn.join('", "')}") that can disclaim branding without actually saying the item isn't the real product`,
      evidence: [
        ...evidenceFor('title', listing.title, titleHits),
        ...evidenceFor('description', listing.description, descriptionHits),
      ],
    };
  }

  // phrases that describe how an item gets to the buyer without saying anything about
  // its actual condition or whether it's sitting in NZ ready to go. on their own these
  // are normal, they're a red flag when they show up with nothing else to back them
  const SOURCING_PHRASES = [
    'overseas warehouse',
    'international warehouse',
    'direct import',
    'direct from factory',
    'ships from overseas',
    'shipped from overseas',
    'shipped internationally',
    'dropship',
    'drop ship',
  ];

  const CONDITION_WORDS = [
    'brand new',
    'new in box',
    'like new',
    'used',
    'second hand',
    'pre-owned',
    'refurbished',
    'condition',
  ];

  const LOCAL_STOCK_WORDS = [
    'nz stock',
    'new zealand stock',
    'local stock',
    'ships from nz',
    'ready to ship',
    'in stock now',
  ];

  function checkVagueSourcing(listing) {
    const combined = `${toText(listing.title)} ${toText(listing.description)}`.toLowerCase();
    const sourcingHits = SOURCING_PHRASES.filter((phrase) => combined.includes(phrase));
    const titleLower = toText(listing.title).toLowerCase();

    if (sourcingHits.length === 0) return null;

    const mentionsCondition = CONDITION_WORDS.some((word) => combined.includes(word));
    const mentionsLocalStock = LOCAL_STOCK_WORDS.some((word) => combined.includes(word));

    const missing = [];
    if (!mentionsCondition) missing.push('condition');
    if (!mentionsLocalStock) missing.push('local stock');

    // sourcing language on its own is only worth a medium flag, it's the combination
    // with nothing said about condition or where the item actually is that makes it worse
    const severity = missing.length === 2 ? 'high' : 'medium';
    const missingNote = missing.length > 0 ? `, with no mention of ${missing.join(' or ')}` : '';

    return {
      id: 'vague-sourcing',
      severity,
      message: `listing uses vague sourcing language ("${sourcingHits.join('", "')}")${missingNote}`,
      evidence: sourcingHits.map((phrase) =>
        titleLower.includes(phrase)
          ? { field: 'title', ...excerptAround(listing.title, phrase) }
          : { field: 'description', ...excerptAround(listing.description, phrase) },
      ),
      missing,
    };
  }

  // thresholds are rough judgement calls, not anything Trade Me publishes.
  // a $300 item is expensive enough that a buyer should expect a track record behind it,
  // and 60 days covers the window where an account could've been spun up just for one sale
  const HIGH_VALUE_THRESHOLD = 300;
  const LOW_REVIEW_COUNT = 10;
  const RECENT_ACCOUNT_DAYS = 60;

  function checkSellerFeedback(listing) {
    const feedback = listing.sellerFeedback;
    if (!feedback || typeof feedback !== 'object' || Array.isArray(feedback)) return null;

    const price = toNumber(listing.price);
    const reviewCount = toNumber(feedback.reviewCount);
    const flags = [];
    const evidence = [];

    if (price !== null && price >= HIGH_VALUE_THRESHOLD && reviewCount !== null && reviewCount < LOW_REVIEW_COUNT) {
      flags.push(`only ${reviewCount} review${reviewCount === 1 ? '' : 's'} on a $${price} item`);
      evidence.push({ field: 'reviewCount', match: `${reviewCount} review${reviewCount === 1 ? '' : 's'}` });
      evidence.push({ field: 'price', match: `$${price}` });
    }

    const memberSinceRaw = feedback.memberSince;
    if (typeof memberSinceRaw === 'string' || typeof memberSinceRaw === 'number') {
      const joinedDate = new Date(memberSinceRaw);
      if (!Number.isNaN(joinedDate.getTime())) {
        const daysSinceJoining = (Date.now() - joinedDate.getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceJoining >= 0 && daysSinceJoining < RECENT_ACCOUNT_DAYS) {
          const days = Math.floor(daysSinceJoining);
          flags.push(`seller account is only ${days} day${days === 1 ? '' : 's'} old`);
          evidence.push({ field: 'memberSince', match: `joined ${days} day${days === 1 ? '' : 's'} ago` });
        }
      }
    }

    if (flags.length === 0) return null;

    return {
      id: 'seller-feedback',
      severity: flags.length > 1 ? 'high' : 'medium',
      message: `seller feedback looks thin for this listing: ${flags.join('; ')}`,
      evidence,
    };
  }

  // signs a description was never actually written for this specific item, it's a
  // template with the details never filled in. all bounded so there's no ReDoS risk
  // from running these against whatever a user pastes in.
  const PLACEHOLDER_PATTERNS = [
    /\[[^\]\n]{1,60}\]/,
    /\{\{[^}\n]{1,60}\}\}/,
    /\blorem ipsum\b/i,
    /\b(insert|enter|add)\s+(product|item|title|description|name)\s*(here)?\b/i,
    /\byour\s+(product|item)\s+(name|title)\s+here\b/i,
    /\bxxxx+\b/i,
  ];

  function findPlaceholderArtifacts(text) {
    const hits = [];
    for (const pattern of PLACEHOLDER_PATTERNS) {
      const match = text.match(pattern);
      if (match) hits.push(match[0].trim());
    }
    return hits;
  }

  // marketing filler that could describe almost any item on the site. one or two of
  // these on their own is normal seller-speak, a description made up of nothing else
  // is a sign nobody wrote anything specific to this particular listing
  const BOILERPLATE_PHRASES = [
    '100% authentic',
    'high quality material',
    'satisfaction guaranteed',
    'fast shipping',
    'great condition',
    'must have item',
    'best price guaranteed',
    'premium quality',
    'as advertised',
  ];

  function findBoilerplatePhrases(text) {
    const lower = text.toLowerCase();
    return BOILERPLATE_PHRASES.filter((phrase) => lower.includes(phrase));
  }

  function checkTemplatedDescription(listing) {
    const description = toText(listing.description);
    if (!description) return null;

    const placeholderHits = findPlaceholderArtifacts(description);
    // a leftover double space is often what's left when a template's product-name
    // placeholder gets deleted without anyone tidying up the gap
    const doubleSpaceCount = (description.match(/ {2,}/g) || []).length;
    const boilerplateHits = findBoilerplatePhrases(description);
    const boilerplateCount = boilerplateHits.length;

    const signals = [];
    const evidence = [];

    if (placeholderHits.length > 0) {
      signals.push(`leftover placeholder text ("${placeholderHits.join('", "')}")`);
      evidence.push(...evidenceFor('description', description, placeholderHits));
    }

    if (doubleSpaceCount >= 2) {
      signals.push('repeated double spaces, often left behind when a product name is swapped out of a template');
      evidence.push({ field: 'description', match: `${doubleSpaceCount} runs of repeated spaces` });
    }

    // three or more of these stacked together with nothing else is a stronger tell than
    // any single phrase, most real listings mix in at least one specific detail
    if (boilerplateCount >= 3) {
      signals.push('reads like generic marketing boilerplate with no specific detail about this item, no size, model, quantity, or anything else that pins it to this listing');
      evidence.push(...evidenceFor('description', description, boilerplateHits));
    }

    if (signals.length === 0) return null;

    return {
      id: 'templated-description',
      severity: placeholderHits.length > 0 ? 'high' : 'medium',
      message: `description looks templated: ${signals.join('; ')}`,
      evidence,
    };
  }

  const rules = [checkHedgeLanguage, checkVagueSourcing, checkSellerFeedback, checkTemplatedDescription];

  function runChecks(listing) {
    return rules
      .map((rule) => rule(listing))
      .filter((result) => result !== null);
  }

  // folds the pattern rule severities and, if it ran, the second opinion's concern
  // level into one overall level. a "low"/"none" concern doesn't push the level up
  // on its own, it's only there to add detail when the rules already have something
  // or found nothing at all
  function computeRiskLevel(triggered, secondOpinionConcernLevel) {
    const severities = triggered.map((result) => result.severity);
    if (secondOpinionConcernLevel === 'high') severities.push('high');
    if (secondOpinionConcernLevel === 'medium') severities.push('medium');

    if (severities.includes('high')) return 'high';
    if (severities.includes('medium')) return 'medium';
    return 'low';
  }

  // ~~~ the demo around the rules ~~~

  // same limits as the real form and services/validateListing.js
  const LIMITS = { title: 200, description: 5000 };
  const MAX_PRICE = 10000000;
  const MAX_REVIEW_COUNT = 10000000;
  const RULE_NAMES = {
    "hedge-language": "Hedge language",
    "vague-sourcing": "Vague sourcing",
    "seller-feedback": "Seller feedback",
    "templated-description": "Templated description"
  };
  const FIELD_NAMES = { title: "Title", description: "Description", price: "Price", reviewCount: "Reviews", memberSince: "Joined" };

  // a date some days back, as the date box wants it (2026-12-22)
  function daysAgo(days) {
    const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const two = n => String(n).padStart(2, "0");
    return date.getFullYear() + "-" + two(date.getMonth() + 1) + "-" + two(date.getDate());
  }

  // made up listings to try. the risky one trips all four rules
  const SAMPLES = {
    risky: () => ({
      title: "Generic whey protein 2kg",
      description: "100% authentic. Premium quality. Fast shipping. Ships from overseas warehouse.",
      price: "320", reviewCount: "3", memberSince: daysAgo(12)
    }),
    ordinary: () => ({
      title: "Mountain bike, medium frame, 29 inch wheels",
      description: "Bought new in 2022 from a Christchurch bike shop. Used condition with a few scratches on the frame, serviced in March. Pick up in Riccarton.",
      price: "450", reviewCount: "240", memberSince: "2015-06-01"
    })
  };

  // el("p", "tm-note", "words") makes <p class="tm-note">words</p>. everything
  // goes in as text, never as HTML, because the rules quote the listing back
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function field(labelText, control) {
    const label = el("label", "tm-field");
    label.appendChild(el("span", "", labelText));
    label.appendChild(control);
    return label;
  }

  function input(name, type, extra) {
    const node = document.createElement(type === "textarea" ? "textarea" : "input");
    if (type !== "textarea") node.type = type;
    node.name = name;
    Object.entries(extra || {}).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  }

  // the same checks as services/validateListing.js, for the fields the demo has
  function readListing(form) {
    const errors = [];
    const listing = {};
    ["title", "description"].forEach(function (name) {
      const value = form.elements[name].value.trim();
      if (value.length > LIMITS[name]) errors.push(FIELD_NAMES[name] + " must be " + LIMITS[name] + " characters or fewer");
      listing[name] = value;
    });
    function number(name, max, whole) {
      const text = form.elements[name].value.trim();
      if (text === "") return undefined;
      const num = Number(text);
      if (!Number.isFinite(num)) { errors.push(FIELD_NAMES[name] + " must be a number"); return undefined; }
      if (num < 0 || num > max) { errors.push(FIELD_NAMES[name] + " must be between 0 and " + max); return undefined; }
      if (whole && !Number.isInteger(num)) { errors.push(FIELD_NAMES[name] + " must be a whole number"); return undefined; }
      return num;
    }
    listing.price = number("price", MAX_PRICE, false);
    const feedback = { reviewCount: number("reviewCount", MAX_REVIEW_COUNT, true), memberSince: form.elements.memberSince.value || undefined };
    if (feedback.reviewCount !== undefined || feedback.memberSince !== undefined) listing.sellerFeedback = feedback;
    // an empty form would come back "low risk", which reads like reassurance
    // about a listing nobody described
    if (!listing.title && !listing.description && errors.length === 0) errors.push("Add at least a listing title or description to check");
    return errors.length ? { errors } : { listing };
  }

  function showReport(out, listing) {
    const triggered = runChecks(listing);
    const risk = computeRiskLevel(triggered);
    out.textContent = "";
    const head = el("p", "tm-level");
    head.appendChild(el("span", "badge risk-" + risk, risk[0].toUpperCase() + risk.slice(1) + " risk"));
    head.appendChild(el("span", "", triggered.length === 0 ? " No rules triggered" : " " + triggered.length + " of 4 rules triggered"));
    out.appendChild(head);

    if (triggered.length) {
      const list = el("ul", "tm-findings");
      triggered.forEach(function (result) {
        const item = el("li");
        const title = el("b", "", RULE_NAMES[result.id] || result.id);
        title.appendChild(el("span", "badge risk-" + result.severity, result.severity));
        item.appendChild(title);
        item.appendChild(el("p", "", result.message[0].toUpperCase() + result.message.slice(1)));
        // what was actually seen in the listing, apart from what it might mean
        // grouped by where it was seen, in the listing's own words
        const seenIn = {};
        result.evidence.forEach(function (seen) {
          (seenIn[seen.field] = seenIn[seen.field] || []).push(seen.match);
        });
        Object.entries(seenIn).forEach(function ([name, matches]) {
          const quote = el("p", "tm-evidence");
          quote.appendChild(el("span", "", (FIELD_NAMES[name] || name) + ": "));
          quote.appendChild(document.createTextNode(matches.join(" · ")));
          item.appendChild(quote);
        });
        list.appendChild(item);
      });
      out.appendChild(list);
    }

    // the same choice services/checkListing.js makes
    const hasHigh = triggered.some(result => result.severity === "high");
    out.appendChild(el("p", "tm-note", hasHigh
      ? "AI second opinion: skipped. A rule already found a high risk, so the real app wouldn't spend an API call here either."
      : "AI second opinion: the real app would ask for one here, because the rules alone can't be sure. This demo runs the rules only."));

    const blank = [];
    if (listing.price === undefined) blank.push("price");
    if (!listing.sellerFeedback) blank.push("seller feedback");
    if (blank.length) out.appendChild(el("p", "tm-note", "Not checked, because it was left blank: " + blank.join(" and ") + ". A gap isn't counted against the listing."));
  }

  window.tmDemo = function (box) {
    if (box.tmReady) return;
    box.tmReady = true;
    box.textContent = "";

    const form = el("form", "tm-form");
    form.noValidate = true;
    form.appendChild(field("Listing title", input("title", "text", { maxlength: LIMITS.title, autocomplete: "off" })));
    form.appendChild(field("Description", input("description", "textarea", { maxlength: LIMITS.description, rows: 4 })));
    const row = el("div", "tm-row");
    row.appendChild(field("Price ($)", input("price", "number", { min: 0, max: MAX_PRICE, step: "any", inputmode: "decimal" })));
    row.appendChild(field("Seller's reviews", input("reviewCount", "number", { min: 0, max: MAX_REVIEW_COUNT, step: 1, inputmode: "numeric" })));
    row.appendChild(field("Seller joined", input("memberSince", "date", { max: daysAgo(0) })));
    form.appendChild(row);

    const buttons = el("div", "tm-buttons");
    const check = el("button", "btn btn-main", "Check this listing");
    check.type = "submit";
    buttons.appendChild(check);
    [["risky", "Fill in a risky listing"], ["ordinary", "Fill in an ordinary listing"]].forEach(function ([key, label]) {
      const button = el("button", "tm-sample", label);
      button.type = "button";
      button.addEventListener("click", function () {
        Object.entries(SAMPLES[key]()).forEach(([name, value]) => { form.elements[name].value = value; });
        form.requestSubmit();
      });
      buttons.appendChild(button);
    });
    form.appendChild(buttons);

    const out = el("div", "tm-report");
    out.setAttribute("role", "status");
    out.appendChild(el("p", "tm-note", "Type a listing, or fill in one of the examples, then check it. Nothing you type leaves your browser."));

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const read = readListing(form);
      if (read.errors) {
        out.textContent = "";
        read.errors.forEach(message => out.appendChild(el("p", "tm-error", message + ".")));
        return;
      }
      showReport(out, read.listing);
    });

    box.appendChild(form);
    box.appendChild(out);
  };
})();
