// A local visitor sandbox. Profiles are for exploring roles, not an authentication boundary.
function localStudio(name, initial, handle) {
  const sessionKey = name + "-profile";
  const connection = new Promise((resolve, reject) => {
    const open = indexedDB.open(name, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("demo");
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  async function store(value) {
    const db = await connection;
    return new Promise((resolve, reject) => {
      const tx = db.transaction("demo", value ? "readwrite" : "readonly");
      const table = tx.objectStore("demo");
      const op = value ? table.put(value, 1) : table.get(1);
      tx.oncomplete = () => resolve(op.result);
      tx.onabort = () => reject(Error("Browser storage unavailable or full."));
    });
  }
  async function hash(secret, salt) {
    const bytes = (s) => new TextEncoder().encode(s);
    const key = await crypto.subtle.importKey(
      "raw",
      bytes(secret),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    return String(
      new Uint8Array(
        await crypto.subtle.deriveBits(
          {
            name: "PBKDF2",
            salt: bytes(salt),
            iterations: 180000,
            hash: "SHA-256",
          },
          key,
          256,
        ),
      ),
    );
  }
  async function request(path, body = {}) {
    const data = (await store()) || structuredClone(initial);
    const user = data.users.find(
      (u) => u.id === Number(sessionStorage.getItem(sessionKey)) && u.active,
    );
    const now = new Date().toISOString().replace("T", " ").slice(0, 19);
    const email = body.email?.trim().toLowerCase();
    const account = data.users.find((u) => u.email === email);
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const profile = (u) =>
      u && {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        active: u.active,
      };
    const valid = async (u, p) =>
      u.salt ? u.digest === (await hash(p, u.salt)) : p === u.demo;
    async function setPassword(u, p) {
      check(p?.length >= 8, "Use at least eight characters.");
      u.salt = crypto.randomUUID();
      u.digest = await hash(p, u.salt);
      delete u.demo;
    }
    if (path === "session")
      return { user: profile(user) || null, csrf: "demo" };
    if (path === "logout") {
      sessionStorage.removeItem(sessionKey);
      return {};
    }
    if (path === "login" || path === "register") {
      let target = account;
      if (path === "register") {
        check(
          data.settings?.registration_enabled !== "false",
          "Registration is closed.",
        );
        check(
          !account && email && body.name.trim(),
          "Enter a name and an unused demo email.",
        );
        target = {
          id: ++data.next,
          name: body.name.trim(),
          email,
          active: true,
          role: "CLIENT",
          created_at: now,
        };
        await setPassword(target, body.password);
        data.users.push(target);
        await store(data);
      } else
        check(
          target?.active && (await valid(target, body.password)),
          "Check your demo credentials or account status.",
        );
      sessionStorage.setItem(sessionKey, target.id);
      return { user: profile(target), csrf: "demo" };
    }
    check(user, "Sign in to continue.");
    if (path.startsWith("admin"))
      check(user.role === "ADMIN", "Admin access required.");
    let result;
    if (path === "profile" || path === "profile/save") {
      check(!account || account === user, "That email is already in use.");
      Object.assign(user, {
        name: body.name.trim(),
        email: email || user.email,
      });
    } else if (path === "password" || path === "profile/password") {
      check(
        await valid(user, body.current_password),
        "Check your current password.",
      );
      await setPassword(user, body.new_password || body.password);
      if (path === "password") sessionStorage.removeItem(sessionKey);
    } else {
      result = await handle(data, path, body, profile(user), {
        now,
        check,
        profile,
      });
      if (result?.read) return result.read;
    }
    await store(data);
    return result || {};
  }
  document.addEventListener("click", async (event) => {
    if (!event.target.closest("[data-reset-demo]")) return;
    if (
      !confirm(
        "Delete all profiles, photos and changes in this browser demo and restore sample data?",
      )
    )
      return;
    await navigator.locks.request(name, () => store(structuredClone(initial)));
    sessionStorage.removeItem(sessionKey);
    location.reload();
  });
  return (path, body) =>
    navigator.locks.request(name, () => request(path, body));
}

const seed = {
  "labels": [
    {
      "id": 1,
      "kind": "category",
      "name": "Tops"
    },
    {
      "id": 2,
      "kind": "category",
      "name": "Bottoms"
    },
    {
      "id": 3,
      "kind": "category",
      "name": "Dresses"
    },
    {
      "id": 4,
      "kind": "category",
      "name": "Shoes"
    },
    {
      "id": 5,
      "kind": "category",
      "name": "Bags"
    },
    {
      "id": 6,
      "kind": "category",
      "name": "Accessories"
    },
    {
      "id": 7,
      "kind": "season",
      "name": "Summer"
    },
    {
      "id": 8,
      "kind": "season",
      "name": "Rainy"
    },
    {
      "id": 9,
      "kind": "season",
      "name": "Winter"
    },
    {
      "id": 10,
      "kind": "season",
      "name": "All season"
    },
    {
      "id": 11,
      "kind": "occasion",
      "name": "College"
    },
    {
      "id": 12,
      "kind": "occasion",
      "name": "Casual"
    },
    {
      "id": 13,
      "kind": "occasion",
      "name": "Party"
    },
    {
      "id": 14,
      "kind": "occasion",
      "name": "Formal"
    },
    {
      "id": 15,
      "kind": "occasion",
      "name": "Wedding"
    },
    {
      "id": 16,
      "kind": "occasion",
      "name": "Travel"
    },
    {
      "id": 17,
      "kind": "occasion",
      "name": "Date"
    }
  ],
  "catalog": [
    {
      "id": 3,
      "name": "Sunday in bloom",
      "category_id": 3,
      "season_id": 7,
      "color": "Ivory floral",
      "image": "assets/photos/floral-dress.png",
      "caption": "Wear a little sunshine, wherever the day goes.",
      "sticker": "bloom",
      "created_at": "2026-12-12 17:05:37.092528",
      "category": "Dresses",
      "season": "Summer"
    },
    {
      "id": 2,
      "name": "Rose-hour satin dress",
      "category_id": 3,
      "season_id": 7,
      "color": "Rose",
      "image": "assets/photos/rose-dress.png",
      "caption": "A little satin. A lot of confidence.",
      "sticker": "party",
      "created_at": "2026-12-12 17:05:37.092252",
      "category": "Dresses",
      "season": "Summer"
    },
    {
      "id": 1,
      "name": "Little lilac dress",
      "category_id": 3,
      "season_id": 7,
      "color": "Lilac",
      "image": "assets/photos/lilac-dress.png",
      "caption": "For slow afternoons and main-character moments.",
      "sticker": "dreamy",
      "created_at": "2026-12-12 17:05:37.091052",
      "category": "Dresses",
      "season": "Summer"
    }
  ],
  "clothing": [
    {
      "id": 12,
      "user_id": 2,
      "name": "Sunday in bloom",
      "category_id": 3,
      "season_id": 7,
      "color": "Ivory floral",
      "notes": "Included sample photo. Add your own picture or personalize this piece.",
      "image": "assets/photos/floral-dress.png",
      "laundry": false,
      "created_at": "2026-12-12 17:05:37.08646",
      "caption": "Wear a little sunshine, wherever the day goes.",
      "sticker": "bloom",
      "category": "Dresses",
      "season": "Summer"
    },
    {
      "id": 11,
      "user_id": 2,
      "name": "Rose-hour satin dress",
      "category_id": 3,
      "season_id": 7,
      "color": "Rose",
      "notes": "Included sample photo. Add your own picture or personalize this piece.",
      "image": "assets/photos/rose-dress.png",
      "laundry": false,
      "created_at": "2026-12-12 17:05:37.079292",
      "caption": "A little satin. A lot of confidence.",
      "sticker": "party",
      "category": "Dresses",
      "season": "Summer"
    },
    {
      "id": 8,
      "user_id": 2,
      "name": "After-hours heels",
      "category_id": 4,
      "season_id": 10,
      "color": "Pink",
      "notes": "A little favorite from my wardrobe.",
      "image": "assets/heels.svg",
      "laundry": false,
      "created_at": "2026-12-12 17:05:16.609365",
      "caption": "",
      "sticker": "",
      "category": "Shoes",
      "season": "All season"
    },
    {
      "id": 7,
      "user_id": 2,
      "name": "Cloud-soft cardigan",
      "category_id": 1,
      "season_id": 9,
      "color": "Lilac",
      "notes": "A little favorite from my wardrobe.",
      "image": "assets/cardigan.svg",
      "laundry": false,
      "created_at": "2026-12-12 17:05:16.608718",
      "caption": "",
      "sticker": "",
      "category": "Tops",
      "season": "Winter"
    },
    {
      "id": 6,
      "user_id": 2,
      "name": "Golden hour necklace",
      "category_id": 6,
      "season_id": 10,
      "color": "Gold",
      "notes": "A little favorite from my wardrobe.",
      "image": "assets/necklace.svg",
      "laundry": false,
      "created_at": "2026-12-12 17:05:16.608101",
      "caption": "",
      "sticker": "",
      "category": "Accessories",
      "season": "All season"
    },
    {
      "id": 5,
      "user_id": 2,
      "name": "The coffee-run tote",
      "category_id": 5,
      "season_id": 10,
      "color": "Tan",
      "notes": "A little favorite from my wardrobe.",
      "image": "assets/bag.svg",
      "laundry": false,
      "created_at": "2026-12-12 17:05:16.604568",
      "caption": "",
      "sticker": "",
      "category": "Bags",
      "season": "All season"
    },
    {
      "id": 4,
      "user_id": 2,
      "name": "City-day sneakers",
      "category_id": 4,
      "season_id": 10,
      "color": "Cream",
      "notes": "A little favorite from my wardrobe.",
      "image": "assets/shoes.svg",
      "laundry": false,
      "created_at": "2026-12-12 17:05:16.603611",
      "caption": "",
      "sticker": "",
      "category": "Shoes",
      "season": "All season"
    },
    {
      "id": 3,
      "user_id": 2,
      "name": "Little lilac dress",
      "category_id": 3,
      "season_id": 7,
      "color": "Lilac",
      "notes": "A little favorite from my wardrobe.",
      "image": "assets/photos/lilac-dress.png",
      "laundry": false,
      "created_at": "2026-12-12 17:05:16.602906",
      "caption": "For slow afternoons and main-character moments.",
      "sticker": "dreamy",
      "category": "Dresses",
      "season": "Summer"
    },
    {
      "id": 2,
      "user_id": 2,
      "name": "Sunday wide-leg jeans",
      "category_id": 2,
      "season_id": 10,
      "color": "Blue",
      "notes": "A little favorite from my wardrobe.",
      "image": "assets/jeans.svg",
      "laundry": false,
      "created_at": "2026-12-12 17:05:16.602194",
      "caption": "",
      "sticker": "",
      "category": "Bottoms",
      "season": "All season"
    },
    {
      "id": 1,
      "user_id": 2,
      "name": "The everyday blouse",
      "category_id": 1,
      "season_id": 7,
      "color": "Blush",
      "notes": "A little favorite from my wardrobe.",
      "image": "assets/blouse.svg",
      "laundry": false,
      "created_at": "2026-12-12 17:05:16.597859",
      "caption": "",
      "sticker": "",
      "category": "Tops",
      "season": "Summer"
    }
  ],
  "outfits": [
    {
      "id": 1,
      "user_id": 2,
      "name": "Coffee & campus",
      "occasion_id": 11,
      "season_id": 7,
      "favorite": true,
      "created_at": "2026-12-12 17:05:16.611406",
      "occasion": "College",
      "season": "Summer",
      "items": [
        1,
        2,
        4,
        5
      ]
    }
  ],
  "plans": [],
  "feedback": [],
  "announcements": [
    {
      "id": 1,
      "title": "A little closet reset",
      "body": "Make room for your favorites. Build a look you love, then give it a day on your calendar.",
      "created_at": "2026-12-12 17:05:16.654466"
    }
  ],
  "rules": [
    {
      "id": 1,
      "season_id": 7,
      "occasion_id": 12,
      "category_id": 1,
      "tip": "Start with a light top and build a breathable, easygoing look.",
      "season": "Summer",
      "occasion": "Casual",
      "category": "Tops"
    }
  ],
  "settings": [
    {
      "setting_key": "banner",
      "setting_value": "A little more you. A little less what to wear."
    },
    {
      "setting_key": "dress_collection_v1",
      "setting_value": "installed"
    },
    {
      "setting_key": "catalog_v1",
      "setting_value": "installed"
    }
  ],
  "users": [
    {
      "id": 2,
      "name": "Riya",
      "email": "riya@closetmuse.local",
      "role": "CLIENT",
      "active": true,
      "created_at": "2026-12-12 17:05:16.579404",
      "demo": "Muse@12345"
    },
    {
      "id": 1,
      "name": "Studio Admin",
      "email": "admin@closetmuse.local",
      "role": "ADMIN",
      "active": true,
      "created_at": "2026-12-12 17:05:15.870406",
      "demo": "Admin@12345"
    }
  ],
  "next": 100,
  "activity": [],
  "reports": []
};
const demoApi = localStudio(
  "queen-v1",
  seed,
  async (db, path, input, user, { check, now, profile }) => {
    const mine = (row) => row.user_id === user.id;
    const find = (rows, id) => rows.find((r) => r.id === Number(id));
    const piece = (id) => find(db.clothing, id);
    const labels = (row) => {
      const result = { ...row };
      for (const key of ["category", "season", "occasion"])
        if (row[key + "_id"])
          result[key] = find(db.labels, row[key + "_id"]).name;
      return result;
    };
    const owned = (r) => ({
      ...labels(r),
      owner: find(db.users, r.user_id)?.name,
    });
    if (path === "state") {
      const clients = db.users.filter((u) => u.role === "CLIENT");
      const totals = (kind) =>
        db.labels
          .filter((l) => l.kind === kind)
          .map((l) => ({
            name: l.name,
            total: db.clothing.filter((c) => c[kind + "_id"] === l.id).length,
          }));
      const growth = {};
      for (const u of clients) {
        const day = u.created_at.slice(0, 10);
        growth[day] = (growth[day] || 0) + 1;
      }
      const view = {
        user,
        settings: db.settings,
        labels: db.labels,
        announcements: db.announcements,
        catalog: db.catalog.map(labels),
        rules: db.rules.map(labels),
        clothing: db.clothing.filter(mine).map(labels),
        outfits: db.outfits
          .filter(mine)
          .map((o) => ({
            ...labels(o),
            items: o.items.map((i) => labels(piece(i))),
          })),
        plans: db.plans
          .filter(mine)
          .map((p) => ({
            ...p,
            outfit_name: find(db.outfits, p.outfit_id).name,
          }))
          .sort((a, b) => a.plan_date.localeCompare(b.plan_date)),
        feedback: db.feedback.filter(mine),
      };
      if (user.role === "ADMIN")
        Object.assign(view, {
          users: db.users.map((u) => ({
            ...profile(u),
            created_at: u.created_at,
          })),
          reports: db.reports.map((r) => ({
            ...owned(r),
            clothing_name: piece(r.clothing_id).name,
            image: piece(r.clothing_id).image,
          })),
          allClothing: db.clothing.map(owned),
          allFeedback: db.feedback.map(owned),
          activity: db.activity,
          categoryStats: totals("category"),
          seasonStats: totals("season"),
          growth: Object.entries(growth).map(([day, total]) => ({
            day,
            total,
          })),
          stats: {
            users: clients.length,
            active_users: clients.filter((u) => u.active).length,
            clothing: db.clothing.length,
            outfits: db.outfits.length,
            pending_feedback: db.feedback.filter((f) => f.status === "Pending")
              .length,
          },
        });
      return { read: view };
    }
    if (path === "upload") {
      const file = input.get("image");
      check(
        ["image/jpeg", "image/png"].includes(file.type),
        "Choose a JPEG or PNG.",
      );
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
      canvas.width = bitmap.width * scale;
      canvas.height = bitmap.height * scale;
      canvas
        .getContext("2d")
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      return { read: { image: canvas.toDataURL("image/png") } };
    }
    const data = { ...input },
      id = Number(data.id);
    delete data.id;
    for (const key in data)
      if (key.endsWith("_id")) data[key] = Number(data[key]);
    const [kind, op] = path.replace("admin/", "").split("/");
    const table =
      {
        catalog: "catalog",
        clothing: "clothing",
        content: "clothing",
        feedback: "feedback",
      }[kind] || kind + "s";
    const rows = db[table],
      row = rows && find(rows, id);
    const remove = (key, test) => (db[key] = db[key].filter((r) => !test(r)));
    const used = (o) => o.items.includes(id);
    if (id && !path.startsWith("admin/"))
      check(row && mine(row), "Item unavailable.");
    if (kind === "user") check(row?.role === "CLIENT", "Select a client.");
    if (kind === "label" && op === "delete")
      check(
        !["clothing", "outfits", "catalog", "rules"].some((k) =>
          db[k].some((r) => r[row.kind + "_id"] === id),
        ),
        "This label is in use.",
      );
    if (kind === "outfit" && op === "save") {
      data.items = [...new Set(data.items.split(",").map(Number))];
      check(
        data.items.length >= 2 &&
          data.items.length <= 12 &&
          data.items.every(
            (i) => piece(i) && mine(piece(i)) && !piece(i).laundry,
          ),
        "Choose 2–12 available pieces.",
      );
    }
    if (kind === "plan" && op === "save") {
      const look = find(db.outfits, data.outfit_id);
      check(
        look && mine(look) && look.items.every((i) => !piece(i).laundry),
        "Choose an outfit with no laundry pending.",
      );
      remove("plans", (p) => mine(p) && p.plan_date === data.plan_date);
    }
    if (path === "admin/banner/save")
      db.settings.find((s) => s.setting_key === "banner").setting_value =
        data.banner;
    else if (op === "delete") {
      if (kind === "user")
        for (const key of [
          "clothing",
          "outfits",
          "plans",
          "feedback",
          "reports",
        ])
          remove(key, (r) => r.user_id === id);
      if (kind === "clothing")
        check(
          !db.outfits.some(used),
          "Remove this piece from your saved outfits first.",
        );
      if (table === "clothing") {
        remove("reports", (r) => r.clothing_id === id);
        for (const outfit of db.outfits.filter(used))
          outfit.items = outfit.items.filter((i) => i !== id);
        remove("outfits", (o) => o.items.length < 2);
      }
      remove(table, (r) => r.id === id);
      remove("plans", (p) => !find(db.outfits, p.outfit_id));
    } else if (op === "toggle") row.active = !row.active;
    else if (op === "resolve") row.status = "Resolved";
    else if (["laundry", "favorite"].includes(op)) row[op] = !row[op];
    else if (row) Object.assign(row, data);
    else {
      if (kind === "clothing") data.laundry = false;
      if (kind === "outfit") data.favorite = false;
      if (["feedback", "report"].includes(kind)) data.status = "Pending";
      db[table].unshift({
        ...data,
        id: ++db.next,
        user_id: user.id,
        created_at: now,
      });
    }
    db.activity.unshift({
      description: kind + " · " + op,
      owner: user.name,
      created_at: now,
    });
    db.activity = db.activity.slice(0, 30);
  },
);
