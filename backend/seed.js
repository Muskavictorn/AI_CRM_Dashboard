import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { User } from "./models/User.js";
import { Lead } from "./models/Lead.js";
import { Contact } from "./models/Contact.js";
import { Note } from "./models/Note.js";
import { Task } from "./models/Task.js";

const DAY = 24 * 60 * 60 * 1000;

const daysAgo = (n) => new Date(Date.now() - n * DAY);
const daysAhead = (n) => new Date(Date.now() + n * DAY);

const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const pickSome = (arr, n) =>
    [...arr].sort(() => Math.random() - 0.5).slice(0, n);

const weighted = (pairs) => {
    const total = pairs.reduce((s, [, w]) => s + w, 0);
    let r = Math.random() * total;
    for (const [v, w] of pairs) {
        if ((r -= w) <= 0) return v;
    }
    return pairs[0][0];
};

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const COMPANIES = [
    ["Acme Corp", "acmecorp.com"], ["Globex", "globex.io"], ["Initech", "initech.com"],
    ["Umbrella Co", "umbrella.co"], ["Soylent", "soylent.io"], ["Hooli", "hooli.com"],
    ["Pied Piper", "piedpiper.com"], ["Vehement Capital", "vehement.io"],
    ["Massive Dynamic", "massivedynamic.com"], ["Wayne Enterprises", "wayne.com"],
    ["Stark Industries", "stark.io"], ["Wonka Industries", "wonka.co"],
    ["Cyberdyne", "cyberdyne.ai"], ["Tyrell Corp", "tyrell.com"],
    ["Aperture Labs", "aperture.io"], ["Black Mesa", "blackmesa.org"],
    ["Oscorp", "oscorp.com"], ["LexCorp", "lexcorp.com"], ["Nakatomi", "nakatomi.co"],
    ["Gekko & Co", "gekko.com"], ["Bluth Company", "bluth.com"],
    ["Dunder Mifflin", "dundermiffin.com"], ["Prestige Worldwide", "prestige.io"],
    ["Vandelay Industries", "vandelay.com"], ["Sterling Cooper", "sterlingcooper.com"],
    ["Wernham Hogg", "wernhamhogg.co"], ["Hanso Foundation", "hanso.org"],
    ["Rich Industries", "rich.io"], ["Pendant Publishing", "pendant.com"],
    ["Kruger Industrial", "kruger.com"], ["Genco Olive Oil", "genco.io"],
    ["Spacely Sprockets", "spacely.io"], ["Monsters Inc", "monsters.co"],
    ["Gringotts", "gringotts.bank"], ["Duff Brewing", "duff.com"],
    ["Planet Express", "planetexpress.com"], ["Soylent Green", "sgreen.io"],
    ["Cogswell Cogs", "cogswell.io"], ["Stark Labs", "starklabs.io"],
    ["Wayne Tech", "waynetech.io"],
];

const FIRST = ["Olivia", "Noah", "Emma", "Liam", "Ava", "Ethan", "Sophia", "Mason", "Isabella", "Lucas"];
const LAST = ["Bennett", "Carter", "Walsh", "Foster", "Mitchell", "Brooks", "Reed", "Hayes", "Coleman", "Patel"];

const TITLES = [
    "VP of Sales", "CTO", "CEO", "Founder", "Head of Operations", "Product Lead",
    "Procurement Manager", "Marketing Director", "Engineering Manager"
];

const TAGS = ["decision-maker", "champion", "technical", "finance", "executive", "warm", "vip", "influencer", "saas", "enterprise"];

const SOURCES = ["Website", "Referral", "Cold Outreach", "Social", "Event", "Other"];

const NOTE_TEMPLATES = [
    (c) => `Discovery call with ${c} went well.`,
    (c) => `${c} has budget concerns on enterprise tier.`,
    (c) => `Legal review is blocking ${c}.`,
    (c) => `Follow up needed with ${c}.`,
    (c) => `${c} requested SOC2 and security docs.`,
];

const TASK_TEMPLATES = [
    (c) => `Send proposal follow-up to ${c}`,
    (c) => `Schedule deep-dive with ${c}`,
    (c) => `Draft ROI doc for ${c}`,
    (c) => `Re-engage ${c}`,
];

const personName = () => `${pick(FIRST)} ${pick(LAST)}`;

// FIXED: avoids email collisions
const emailFor = (name, domain) => {
    const first = slug(name.split(" ")[0]);
    const last = slug(name.split(" ")[1]);
    const randId = rand(100, 9999);
    return `${first}.${last}${randId}@${domain}`;
};

const run = async () => {
    await connectDB();

    let user = await User.findOne({ email: "alex@timetoprogram.com" });

    if (user) {
        await Promise.all([
            Lead.deleteMany({ owner: user._id }),
            Contact.deleteMany({ owner: user._id }),
            Note.deleteMany({ owner: user._id }),
            Task.deleteMany({ owner: user._id }),
        ]);
    } else {
        user = await User.create({
            name: "Alex Carter",
            email: "alex@timetoprogram.com",
            password: "Test@1234",
            company: "Time To Program",
        });
    }

    const owner = user._id;

    // FIXED: global ordering instead of per-status bug
    let globalOrder = 0;

    const leadDocs = [];
    const usedCompanies = pickSome(COMPANIES, 40);

    for (let i = 0; i < 40; i++) {
        const [company, domain] = usedCompanies[i] || pick(COMPANIES);
        const name = personName();

        const status = weighted([
            ["New", 28], ["Qualified", 24], ["Proposal", 20], ["Won", 16], ["Lost", 12],
        ]);

        const ageDays = (status === "Won" || status === "Lost")
            ? rand(20, 175)
            : rand(0, 120);

        leadDocs.push({
            owner,
            name,
            email: emailFor(name, domain),
            phone: `+1 555 ${rand(100, 999)}-${rand(1000, 9999)}`,
            status,
            priority: weighted([["High", 35], ["Medium", 45], ["Low", 20]]),
            source: pick(SOURCES),
            value: rand(8, 220) * 1000,
            notes: pick([
                "Inbound demo request",
                "Referral lead",
                "Conference lead",
                "Cold outreach",
                "Trial active",
                "",
            ]),
            tags: pickSome(["saas", "enterprise", "smb", "priority"], rand(0, 2)),
            order: globalOrder++, // FIXED
            createdAt: daysAgo(ageDays),
            updatedAt: daysAgo(rand(0, Math.min(ageDays, 14))),
        });
    }

    const leads = await Lead.insertMany(leadDocs);

    const contactDocs = [];

    for (let i = 0; i < 26; i++) {
        const [company, domain] = pick(COMPANIES);
        const name = personName();

        contactDocs.push({
            owner,
            name,
            title: pick(TITLES),
            company,
            email: emailFor(name, domain),
            phone: `+1 555 ${rand(100, 999)}-${rand(1000, 9999)}`,
            tags: pickSome(TAGS, rand(1, 3)),
            favorite: Math.random() < 0.22,
            notes: Math.random() < 0.5 ? pick([
                "Primary contact",
                "Prefers email",
                "Met at event",
                "Technical evaluator",
                "",
            ]) : "",
            createdAt: daysAgo(rand(0, 160)),
        });
    }

    await Contact.insertMany(contactDocs);

    const noteDocs = [];

    for (let i = 0; i < 22; i++) {
        const lead = pick(leads);
        noteDocs.push({
            owner,
            content: pick(NOTE_TEMPLATES)(lead.company),
            lead: lead._id,
            pinned: Math.random() < 0.25,
            createdAt: daysAgo(rand(0, 90)),
        });
    }

    await Note.insertMany(noteDocs);

    const taskDocs = [];

    for (let i = 0; i < 28; i++) {
        const lead = pick(leads);

        const bucket = weighted([
            ["overdue", 22], ["today", 12], ["upcoming", 46], ["completed", 20],
        ]);

        let dueDate, status, completedAt = null;

        if (bucket === "overdue") {
            dueDate = daysAgo(rand(1, 18));
            status = weighted([["Pending", 60], ["In Progress", 40]]);
        } else if (bucket === "today") {
            dueDate = new Date();
            status = weighted([["Pending", 50], ["In Progress", 50]]);
        } else if (bucket === "upcoming") {
            dueDate = daysAhead(rand(1, 30));
            status = weighted([["Pending", 65], ["In Progress", 35]]);
        } else {
            dueDate = daysAgo(rand(1, 20));
            status = "Completed";
            completedAt = daysAgo(rand(0, 10));
        }

        taskDocs.push({
            owner,
            title: pick(TASK_TEMPLATES)(lead.company),
            description: Math.random() < 0.5 ? pick([
                "Reference pricing doc",
                "Work with engineering",
                "Confirm timeline",
                "",
            ]) : "",
            dueDate,
            status,
            priority: weighted([["High", 35], ["Medium", 45], ["Low", 20]]),
            relatedLead: lead._id,
            completedAt,
            createdAt: daysAgo(rand(0, 40)),
        });
    }

    await Task.insertMany(taskDocs);

    console.log("✅ Seed complete:");
    console.log(` • ${leads.length} leads`);
    console.log(` • ${contactDocs.length} contacts`);
    console.log(` • ${noteDocs.length} notes`);
    console.log(` • ${taskDocs.length} tasks`);
    console.log("Login -> alex@timetoprogram.com / Test@1234");

    await mongoose.connection.close();
    process.exit(0);
};

run().catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
});