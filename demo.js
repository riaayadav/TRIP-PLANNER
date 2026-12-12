// A local visitor sandbox. Profiles are for exploring roles, not an authentication boundary.
function localStudio(name, initial, handle) {
  const sessionKey = name + '-profile';
  const connection = new Promise((resolve, reject) => {
    const open = indexedDB.open(name, 1);
    open.onupgradeneeded = () => open.result.createObjectStore('demo');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  async function store(value) {
    const db = await connection;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('demo', value ? 'readwrite' : 'readonly');
      const table = tx.objectStore('demo');
      const op = value ? table.put(value, 1) : table.get(1);
      tx.oncomplete = () => resolve(op.result);
      tx.onabort = () => reject(Error('Browser storage unavailable or full.'));
    });
  }
  async function hash(secret, salt) {
    const bytes = (s) => new TextEncoder().encode(s);
    const key = await crypto.subtle.importKey('raw', bytes(secret), 'PBKDF2', false, [
      'deriveBits',
    ]);
    return String(
      new Uint8Array(
        await crypto.subtle.deriveBits(
          {
            name: 'PBKDF2',
            salt: bytes(salt),
            iterations: 180000,
            hash: 'SHA-256',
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
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const email = body.email?.trim().toLowerCase();
    const account = data.users.find((u) => u.email === email);
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const profile = (u) =>
      u && { id: u.id, name: u.name, email: u.email, role: u.role, active: u.active };
    const valid = async (u, p) => (u.salt ? u.digest === (await hash(p, u.salt)) : p === u.demo);
    async function setPassword(u, p) {
      check(p?.length >= 8, 'Use at least eight characters.');
      u.salt = crypto.randomUUID();
      u.digest = await hash(p, u.salt);
      delete u.demo;
    }
    if (path === 'session') return { user: profile(user) || null, csrf: 'demo' };
    if (path === 'logout') {
      sessionStorage.removeItem(sessionKey);
      return {};
    }
    if (path === 'login' || path === 'register') {
      let target = account;
      if (path === 'register') {
        check(data.settings?.registration_enabled !== 'false', 'Registration is closed.');
        check(!account && email && body.name.trim(), 'Enter a name and an unused demo email.');
        target = {
          id: ++data.next,
          name: body.name.trim(),
          email,
          active: true,
          role: 'CLIENT',
          created_at: now,
        };
        await setPassword(target, body.password);
        data.users.push(target);
        await store(data);
      } else
        check(
          target?.active && (await valid(target, body.password)),
          'Check your demo credentials or account status.',
        );
      sessionStorage.setItem(sessionKey, target.id);
      return { user: profile(target), csrf: 'demo' };
    }
    check(user, 'Sign in to continue.');
    if (path.startsWith('admin')) check(user.role === 'ADMIN', 'Admin access required.');
    let result;
    if (path === 'profile' || path === 'profile/save') {
      check(!account || account === user, 'That email is already in use.');
      Object.assign(user, { name: body.name.trim(), email: email || user.email });
    } else if (path === 'password' || path === 'profile/password') {
      check(await valid(user, body.current_password), 'Check your current password.');
      await setPassword(user, body.new_password || body.password);
      if (path === 'password') sessionStorage.removeItem(sessionKey);
    } else {
      result = await handle(data, path, body, profile(user), { now, check, profile });
      if (result?.read) return result.read;
    }
    await store(data);
    return result || {};
  }
  document.addEventListener('click', async (event) => {
    if (!event.target.closest('[data-reset-demo]')) return;
    if (
      !confirm(
        'Delete all profiles, photos and changes in this browser demo and restore sample data?',
      )
    )
      return;
    await navigator.locks.request(name, () => store(structuredClone(initial)));
    sessionStorage.removeItem(sessionKey);
    location.reload();
  });
  return (path, body) => navigator.locks.request(name, () => request(path, body));
}

const seed = {
  "destinations": [
    {
      "id": 2,
      "name": "Goa",
      "region": "Western India",
      "description": "A coastal escape with beach walks, heritage streets and local food.",
      "season": "Winter",
      "category": "Beach",
      "daily_cost": 3500.0,
      "duration": 4,
      "activities": "Beach,Food,Culture",
      "attractions": "Fontainhas,Palolem Beach,Fort Aguada",
      "image": "coast.jpg",
      "active": true
    },
    {
      "id": 4,
      "name": "Jaipur",
      "region": "Rajasthan, India",
      "description": "Explore pink sandstone architecture, royal courtyards and colorful markets.",
      "season": "Winter",
      "category": "Culture",
      "daily_cost": 3000.0,
      "duration": 3,
      "activities": "Culture,Food,Shopping",
      "attractions": "Amber Fort,City Palace,Hawa Mahal",
      "image": "city.jpg",
      "active": true
    },
    {
      "id": 1,
      "name": "Manali",
      "region": "Himachal Pradesh, India",
      "description": "Pine forests, mountain trails and slow mornings in the Himalayas.",
      "season": "Summer",
      "category": "Adventure",
      "daily_cost": 2800.0,
      "duration": 5,
      "activities": "Hiking,Photography,Nature",
      "attractions": "Solang Valley,Old Manali,Jogini Falls",
      "image": "mountains.jpg",
      "active": true
    },
    {
      "id": 3,
      "name": "Munnar",
      "region": "Kerala, India",
      "description": "Rolling tea gardens, misty viewpoints and peaceful hill-country stays.",
      "season": "Monsoon",
      "category": "Nature",
      "daily_cost": 2600.0,
      "duration": 3,
      "activities": "Nature,Photography,Relaxation",
      "attractions": "Tea Museum,Mattupetty Dam,Top Station",
      "image": "mountains.jpg",
      "active": true
    },
    {
      "id": 6,
      "name": "Rishikesh",
      "region": "Uttarakhand, India",
      "description": "Riverside walks, yoga and outdoor adventures in the Himalayan foothills.",
      "season": "Autumn",
      "category": "Adventure",
      "daily_cost": 2200.0,
      "duration": 3,
      "activities": "Adventure,Nature,Wellness",
      "attractions": "Triveni Ghat,Beatles Ashram,Neer Garh Falls",
      "image": "mountains.jpg",
      "active": true
    },
    {
      "id": 5,
      "name": "Udaipur",
      "region": "Rajasthan, India",
      "description": "Lakeside sunsets, palaces and unhurried walks through the old city.",
      "season": "Autumn",
      "category": "Relaxation",
      "daily_cost": 3200.0,
      "duration": 3,
      "activities": "Culture,Relaxation,Photography",
      "attractions": "Lake Pichola,City Palace,Saheliyon Ki Bari",
      "image": "city.jpg",
      "active": true
    }
  ],
  "trips": [
    {
      "id": 1,
      "user_id": 2,
      "destination_id": 2,
      "title": "Goa by the sea",
      "start_date": "2027-01-20",
      "end_date": "2027-01-22",
      "people": 2,
      "interests": "Food",
      "budget": 28000.0,
      "status": "PLANNED",
      "created_at": "2026-12-12 17:09:53.225323",
      "itinerary": [
        {
          "id": 1,
          "trip_id": 1,
          "day_number": 1,
          "time_slot": "09:00",
          "title": "Fontainhas",
          "note": "Suggested stop. Check opening hours and local conditions before travel."
        },
        {
          "id": 2,
          "trip_id": 1,
          "day_number": 2,
          "time_slot": "09:00",
          "title": "Palolem Beach",
          "note": "Suggested stop. Check opening hours and local conditions before travel."
        },
        {
          "id": 3,
          "trip_id": 1,
          "day_number": 3,
          "time_slot": "09:00",
          "title": "Fort Aguada",
          "note": "Suggested stop. Check opening hours and local conditions before travel."
        }
      ],
      "expenses": [],
      "packing": [
        {
          "id": 1,
          "trip_id": 1,
          "category": "Clothes",
          "label": "Comfortable clothes",
          "packed": false
        },
        {
          "id": 2,
          "trip_id": 1,
          "category": "Documents",
          "label": "ID and travel reservations",
          "packed": false
        },
        {
          "id": 3,
          "trip_id": 1,
          "category": "Toiletries",
          "label": "Toothbrush and personal care",
          "packed": false
        },
        {
          "id": 4,
          "trip_id": 1,
          "category": "Electronics",
          "label": "Phone charger and power bank",
          "packed": false
        },
        {
          "id": 5,
          "trip_id": 1,
          "category": "Season essentials",
          "label": "Warm layers",
          "packed": false
        }
      ]
    }
  ],
  "wishlist": [],
  "memories": [],
  "feedback": [],
  "settings": {
    "announcement": "Your next chapter starts somewhere new.",
    "registration_enabled": "true",
    "support_email": "support@example.com"
  },
  "users": [
    {
      "id": 2,
      "name": "Riya",
      "email": "riya@example.test",
      "role": "CLIENT",
      "active": true,
      "created_at": "2026-12-12 17:08:59.347647",
      "demo": "RoamStudio123!"
    },
    {
      "id": 1,
      "name": "Administrator",
      "email": "admin@example.test",
      "role": "ADMIN",
      "active": true,
      "created_at": "2026-12-12 17:07:26.545441",
      "demo": "RoamStudio123!"
    }
  ],
  "next": 100,
  "bookings": [],
  "packages": [],
  "hotels": [],
  "transport": [],
  "audit": []
};
function offsetDate(date, days) {
  return new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);
}
const baseDate = new Date().toISOString().slice(0, 10);
const sample = seed.trips[0];
sample.start_date = offsetDate(baseDate, 14);
sample.end_date = offsetDate(baseDate, 16);
sample.expenses = [
  { id: 11, category: 'Hotel', label: 'Two nights by the beach', amount: 8400 },
  { id: 12, category: 'Transport', label: 'Return tickets', amount: 5800 },
];
seed.trips.push({
  ...sample,
  id: 2,
  title: 'Jaipur heritage walk',
  destination_id: 4,
  start_date: offsetDate(baseDate, -9),
  end_date: offsetDate(baseDate, -7),
  status: 'COMPLETED',
  itinerary: [
    { id: 13, title: 'Amber Fort', day_number: 1, time_slot: '09:30', note: 'Morning tour' },
  ],
  packing: [],
  expenses: [],
});
seed.hotels.push({
  id: 7,
  name: 'Palm Court',
  location: 'Panaji',
  active: true,
  amenities: 'Breakfast, Wi-Fi',
  description: 'A courtyard stay by the river.',
});
seed.transport.push({
  id: 8,
  name: 'Coastal Cab',
  mode: 'Car',
  active: true,
  route_details: 'Airport and local sightseeing',
  description: 'Air-conditioned car',
});
seed.packages.push({
  id: 9,
  version: 1,
  active: true,
  name: 'Three days in Goa',
  destination: 'Goa',
  destination_id: 2,
  season: 'Winter',
  hotel_id: 7,
  hotel: 'Palm Court',
  transport_id: 8,
  transport: 'Coastal Cab',
  image: 'coast.jpg',
  price: 9800,
  duration: 3,
  max_people: 6,
  description: 'Walk through Fontainhas, explore the coast and share a sunset by the fort.',
  itinerary: 'Day 1 · Fontainhas\nDay 2 · Palolem Beach\nDay 3 · Fort Aguada',
  inclusions: 'Two nights, breakfast and transfers',
  exclusions: 'Flights and personal expenses',
  terms: 'Sample booking only. No reservation or charge.',
});

document.addEventListener('click', async (event) => {
  const role = event.target.closest('[data-demo]')?.dataset.demo;
  if (!role) return;
  try {
    clearSelections();
    await demoApi('login', { email: role + '@example.test', password: 'RoamStudio123!' });
    location.hash = 'home';
    await start();
  } catch (error) {
    toast(error.message, true);
  }
});

const demoApi = localStudio('roam-v1', seed, (db, url, body, user, { check, profile, now }) => {
  const [path, query] = url.split('?'),
    params = new URLSearchParams(query);
  const mine = (row) => row.user_id === user.id;
  const find = (list, id) => list.find((x) => x.id === Number(id));
  const ownTrip = (id) => find(db.trips.filter(mine), id);
  const create = (values) => ({ ...values, id: ++db.next, user_id: user.id, created_at: now });
  const data = { ...body };
  for (const key of [
    'id',
    'destination_id',
    'trip_id',
    'people',
    'budget',
    'amount',
    'rating',
    'day_number',
    'price',
    'max_people',
    'duration',
    'daily_cost',
    'package_id',
  ])
    if (key in data) data[key] = Number(data[key]);
  const { id, action } = data;
  const active = (r) => r.active;
  const upsert = (rows, values) => {
    if (!id) {
      const item = create(values);
      rows.unshift(item);
      return item;
    }
    const item = find(rows, id);
    check(item, 'This record is unavailable.');
    if (action === 'delete') rows.splice(rows.indexOf(item), 1);
    else Object.assign(item, values);
    return item;
  };
  if (path === 'data') {
    const trips = db.trips
      .filter(mine)
      .map((t) => ({
        ...t,
        destination: find(db.destinations, t.destination_id).name,
        estimated_total: t.expenses.reduce((total, e) => total + e.amount, 0),
      }))
      .sort((a, b) => b.start_date.localeCompare(a.start_date));
    return {
      read: {
        trips,
        settings: db.settings,
        destinations: db.destinations.filter(active),
        wishlist: db.destinations.filter(
          (d) => d.active && db.wishlist.some((w) => mine(w) && w.destination_id === d.id),
        ),
        memories: db.memories.filter(mine),
        feedback: db.feedback.filter(mine),
      },
    };
  }
  if (path === 'admin') {
    const q = params.get('q') || '';
    const users = db.users
      .filter((u) => (u.name + ' ' + u.email).toLowerCase().includes(q.toLowerCase()))
      .map((u) => ({ ...profile(u), created_at: u.created_at }));
    const user_page = Number(params.get('user_page')) || 1,
      feedback_page = Number(params.get('feedback_page')) || 1;
    const page = (rows, n) => rows.slice(50 * (n - 1), 50 * n);
    return {
      read: {
        users: page(users, user_page),
        feedback: page(db.feedback, feedback_page),
        audit: db.audit,
        settings: db.settings,
        destinations: db.destinations,
        pagination: {
          q,
          user_page,
          feedback_page,
          user_total: users.length,
          feedback_total: db.feedback.length,
        },
        stats: {
          users: db.users.length,
          trips: db.trips.length,
          destinations: db.destinations.length,
          rating: db.feedback.length
            ? db.feedback.reduce((sum, f) => sum + f.rating, 0) / db.feedback.length
            : null,
        },
      },
    };
  }
  if (path === 'trip' && query) {
    const trip = ownTrip(params.get('id'));
    check(trip, 'Trip unavailable.');
    return { read: trip };
  }
  if (path === 'trip') {
    const days = tripDurationDays(data),
      dest = find(db.destinations, data.destination_id);
    check(days >= 1 && days <= 60, 'Choose a trip of 1–60 days.');
    check(dest?.active, 'Choose a published destination.');
    if (id) {
      const t = ownTrip(id);
      check(t?.status === 'PLANNED', 'Only planned trips can be edited.');
      check(
        !t.itinerary.some((i) => i.day_number > days),
        'Move activities outside the new dates first.',
      );
      Object.assign(t, data);
      return { id };
    }
    const trip = create({ ...data, status: 'PLANNED', expenses: [], packing: [], itinerary: [] });
    if (data.itinerary_mode !== 'blank')
      trip.itinerary = dest.attractions
        .split(',')
        .filter(Boolean)
        .slice(0, days)
        .map((title, i) =>
          create({
            day_number: i + 1,
            title: title.trim(),
            time_slot: '09:00',
            note: 'Check opening hours before visiting.',
          }),
        );
    const seasonal = {
      Winter: 'Warm layers',
      Monsoon: 'Rain jacket',
      Summer: 'Sunscreen',
      Autumn: 'Light jacket',
    };
    trip.packing = sample.packing.map((p) =>
      create({
        ...p,
        label:
          p.category === 'Season essentials' ? seasonal[dest.season] || 'Walking shoes' : p.label,
        trip_id: trip.id,
      }),
    );
    db.trips.unshift(trip);
    return { id: trip.id };
  }
  if (['packages', 'admin/packages', 'booking'].includes(path)) {
    for (const p of db.packages) {
      const hotel = find(db.hotels, p.hotel_id),
        ride = find(db.transport, p.transport_id);
      Object.assign(p, {
        hotel: hotel?.name || p.hotel,
        hotel_location: hotel?.location,
        hotel_description: hotel?.description,
        amenities: hotel?.amenities,
        transport: ride?.name || p.transport,
        mode: ride?.mode || p.transport,
        route_details: ride?.route_details,
        transport_description: ride?.description,
        season: find(db.destinations, p.destination_id)?.season || 'All seasons',
      });
    }
  }
  if (path === 'packages' || path === 'admin/packages') {
    const admin = path.startsWith('admin');
    return {
      read: {
        packages: db.packages.filter((p) => admin || p.active),
        bookings: db.bookings.filter((b) => admin || mine(b)),
        destinations: db.destinations,
        transport: db.transport,
        hotels: db.hotels,
      },
    };
  }
  if (['expenses', 'packing', 'itinerary'].includes(path)) {
    const trip = ownTrip(data.trip_id);
    check(trip?.status === 'PLANNED', 'Only planned trips can be edited.');
    if (path === 'packing' && !id) data.packed = false;
    upsert(trip[path], data);
    trip.itinerary.sort(
      (a, b) => a.day_number - b.day_number || a.time_slot.localeCompare(b.time_slot),
    );
  } else if (path === 'trip-status') {
    const trip = ownTrip(id);
    check(trip?.status === 'PLANNED', 'Trip cannot be changed.');
    check(
      data.status !== 'COMPLETED' || trip.end_date <= localDate(),
      'Complete the trip after the return date.',
    );
    trip.status = data.status;
  } else if (path === 'wishlist') {
    db.wishlist = db.wishlist.filter((w) => !mine(w) || w.destination_id !== data.destination_id);
    if (data.saved) db.wishlist.push(create(data));
  } else if (path === 'memory' || path === 'feedback') {
    if (action === 'delete') db.memories = db.memories.filter((m) => !mine(m) || m.id !== id);
    else {
      const trip = ownTrip(data.trip_id);
      check(trip?.status === 'COMPLETED', 'Choose a completed trip.');
      if (path === 'memory')
        db.memories.unshift(create({ ...data, trip_title: trip.title, has_photo: !!data.photo }));
      else db.feedback.unshift(create({ ...data, title: trip.title, name: user.name }));
    }
  } else if (path === 'booking') {
    const p = find(db.packages, data.package_id);
    check(
      p?.active && p.version == data.version && data.accepted_terms,
      'Review the current package and accept the terms.',
    );
    check(data.people >= 1 && data.people <= p.max_people, 'Check traveler count.');
    if (db.bookings.some((b) => b.request_key === data.request_key)) return {};
    const total = p.price * data.people;
    db.bookings.unshift(
      create({
        ...data,
        customer: user.name,
        email: user.email,
        package_name: p.name,
        snapshot: JSON.stringify(p),
        end_date: offsetDate(data.start_date, p.duration - 1),
        status: 'REQUESTED',
        payments: [],
        paid: 0,
        total,
        balance: total,
        payment_status: 'UNPAID',
      }),
    );
  } else if (path.includes('booking-status') || path.includes('payment')) {
    const b = find(db.bookings, id || data.booking_id);
    check(b && (mine(b) || user.role === 'ADMIN'), 'Booking unavailable.');
    if (data.status) {
      check(
        b.status === data.status ||
          (b.status === 'REQUESTED' && ['CONFIRMED', 'CANCELLED'].includes(data.status)) ||
          (b.status === 'CONFIRMED' &&
            user.role === 'ADMIN' &&
            ['COMPLETED', 'CANCELLED'].includes(data.status)),
        'Invalid status change.',
      );
      b.status = data.status;
    } else {
      const amount = data.amount ?? b.balance,
        refund = data.kind === 'REFUND';
      const reference = data.reference || data.request_key;
      check(
        !db.bookings.some((x) => x.payments.some((p) => p.reference === reference)),
        'Use a new reference.',
      );
      check(
        amount > 0 && (refund ? amount <= b.paid : b.status !== 'CANCELLED' && amount <= b.balance),
        'Amount exceeds the available balance.',
      );
      b.paid = Number((b.paid + (refund ? -amount : amount)).toFixed(2));
      b.balance = Number((b.total - b.paid).toFixed(2));
      b.payment_status = b.paid === 0 ? 'REFUNDED' : b.balance ? 'PARTIAL' : 'PAID';
      b.payments.unshift(create({ ...data, amount, reference, kind: data.kind || 'RECEIPT' }));
    }
  } else if (path === 'admin/settings') Object.assign(db.settings, data);
  else if (path === 'admin/user') {
    const u = find(db.users, id);
    check(u?.role === 'CLIENT', 'Select a traveler.');
    u.active = data.active;
  } else if (path === 'admin/feedback') find(db.feedback, id).response = data.response;
  else if (path === 'admin/destination') {
    data.image = data.photo || find(db.destinations, id)?.image || 'city.jpg';
    delete data.photo;
    upsert(db.destinations, data);
  } else if (path === 'admin/package') {
    const old = find(db.packages, id);
    if (action !== 'delete') {
      for (const [key, list] of [
        ['destination', db.destinations],
        ['hotel', db.hotels],
        ['transport', db.transport],
      ]) {
        data[key] = data[key + '_name'];
        data[key + '_id'] = list.find((i) => i.name === data[key])?.id;
      }
      data.image = data.photo || data.image || old?.image || 'mountains.jpg';
      delete data.photo;
      data.version = (old?.version || 0) + 1;
    }
    upsert(db.packages, data);
  } else if (['admin/hotel', 'admin/transport'].includes(path)) {
    const kind = path.split('/')[1];
    if (action === 'delete' || !data.active)
      check(
        !db.packages.some((p) => p.active && p[kind + '_id'] === id),
        'Unpublish linked packages first.',
      );
    upsert(kind === 'hotel' ? db.hotels : db.transport, data);
  } else throw Error('Unknown demo operation.');
  if (path.startsWith('admin/'))
    db.audit.unshift({
      name: user.name,
      action: path.slice(6),
      created_at: now,
      target_id: id || db.next,
    });
});
