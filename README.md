# 🍜 Food Trail

**Plan the shortest route through the food spots you want to try.**

Food Trail is a full-stack web app built with the **MERN stack** (MongoDB, Express, React, Node.js).
You save the places you want to eat at, and with one click the app puts them in the shortest order,
tells you what time you will reach each place, and warns you if a place will be closed when you get there.

![Planning a route: before and after](docs/screenshots/plan-demo.gif)

_The demo trail has 8 real food places in Pune. Planning the route brings it from **28.9 km down to 8.1 km**,
and the "closed when you arrive" warning goes away._

**Live demo: [food-trail.onrender.com](https://food-trail.onrender.com)**. Log in with `demo@foodtrail.app` / `demo1234` (it has food trails in 7 Indian cities), or create your own account.
_It runs on a free server that sleeps when nobody is using it, so the first visit can take about a minute to load._

---

## The problem

When you explore a city for food, you usually have a list of places saved from Instagram or from friends.
Most people visit them in the order they saved them. That means:

- going back and forth across the city,
- wasting time and fuel,
- reaching a famous bakery after it has already closed.

## The solution

In Food Trail you make a **trail**: a list of food spots for one outing. Then you click **Plan best route**. The app:

1. puts the spots in the **shortest order**,
2. shows **what time** you will reach and leave each place,
3. **warns** you if a place will be closed when you arrive, or if you will have to wait for it to open.

On the day itself, you follow the route and tick off each place as you visit it.

---

## Features

- **Accounts:** sign up with email and password, or with **Continue with Google**. Passwords are hashed, and login uses JWT tokens.
- **Trails:** create, edit and delete trails, each with a name, city, start time, travel mode (walk, scooter or car) and budget.
- **Food spots:** add a spot by **searching a real place name** or by **tapping the map**. You can edit or remove spots and mark them as visited.
- **Plan best route:** one click puts the spots in the shortest order.
- **Timeline:** arrival and leaving time at every spot, plus distance and travel time between spots.
- **Warnings:** closed when you arrive, arriving before opening time (with the wait time shown), and going over budget.
- **Map:** numbered pins and the route line. After planning, the old route is shown as a grey dashed line, so you can see the difference.
- **Clear errors:** every form shows the exact problem under the field that has it.
- **Privacy policy and terms pages** in plain English, open to everyone (`/privacy`, `/terms`).
- **Works on phones:** on small screens the map moves to the top.

## User workflow

```
Sign up / log in  →  Create a trail  →  Add food spots  →  Plan best route  →  Follow it and tick off spots
```

A demo account is included with sample food trails in **7 cities**: Pune, Mumbai, Delhi, Bengaluru, Hyderabad, Kolkata and Chennai
(41 real places; see [Setup](#setup-and-installation)).

---

## How the route planning works

Finding the shortest order to visit many places is a famous problem in computer science, called the
**travelling salesman problem**. Checking every possible order is too slow: 10 places already have more than
3.6 million orders. So the app uses two simple ideas that work very well:

1. **Nearest next.** Start at one place. Then always go to the closest place you have not visited yet.
2. **Untangle.** If two parts of the route cross each other like an **X**, reversing the part between them
   always makes the route shorter. Keep doing this until no reversal helps. (This is called **2-opt**.)

The app runs this starting from **every** place, and also from **your own order**, and keeps the shortest result.
Because your own order is one of the options, the plan is **never worse** than what you had.

**One more detail:** a route and the same route backwards are equally long. So the app checks both directions
against the opening times, and picks the one with fewer closed places and less waiting.

The automated tests compare the result with **brute force** (trying every possible order) on small trails,
and the planner finds the truly shortest route every time.

📄 Code: [`server/src/services/routePlanner.js`](server/src/services/routePlanner.js) and
[`server/src/services/schedule.js`](server/src/services/schedule.js)

---

## Technologies used

| Part           | Technology                                          | Why                                                                         |
| -------------- | --------------------------------------------------- | --------------------------------------------------------------------------- |
| Frontend       | **React 19**, Vite                                  | Components and a fast development server                                    |
| Page routing   | React Router                                        | Separate pages: login, my trails, one trail                                 |
| Map            | Leaflet, react-leaflet, OpenStreetMap map tiles     | Free and open, no API key needed                                            |
| Backend        | **Node.js 22+**, **Express 5**                      | REST API. Express 5 sends errors from async code to the error handler automatically |
| Database       | **MongoDB**, Mongoose                               | A trail and its stops are saved together as one document                    |
| Validation     | Zod (incoming requests) and Mongoose (database rules) | Two layers: check the request first, and keep the data safe in the database |
| Login          | JSON Web Tokens (JWT), bcryptjs                     | Stateless login; passwords are never stored as plain text                   |
| Google sign-in | Google Identity Services (`@react-oauth/google`), `google-auth-library` | One-click sign-in; the server checks Google's token with Google's official library |
| Security       | Helmet, CORS                                        | Safe HTTP headers; only our frontend may call the API                       |
| Place search   | OpenStreetMap Nominatim (called by our server)      | Free place search                                                           |
| Testing        | Node.js test runner, Supertest, mongodb-memory-server | API tests run against a temporary in-memory database                      |
| Code quality   | ESLint, Prettier                                    | Same code style everywhere, common mistakes caught early                    |
| Hosting        | Render (free web service), MongoDB Atlas (free database) | One server for the API and the app; settings are in `render.yaml`      |

---

## Application architecture

```mermaid
flowchart LR
    B["Browser<br/>React app"] -- "JSON over HTTP<br/>/api/..." --> E["Express API<br/>(Node.js)"]
    E -- Mongoose --> D[("MongoDB")]
    E -- "place search" --> N["OpenStreetMap<br/>Nominatim"]
    B -- "map images" --> T["OpenStreetMap<br/>tile server"]
    B -- "Continue with Google" --> G["Google<br/>sign-in"]
    E -. "checks Google's signature" .-> G
```

**What happens inside the API for one request** (for example, clicking _Plan best route_):

```
route  →  requireAuth (is the user logged in?)  →  validate (is the data correct?)
       →  controller (loads the trail from MongoDB, calls the services, saves the result)
       →  JSON reply
any error at any step  →  error handler  →  { "error": { "message": "...", "details": [...] } }
```

**How "Continue with Google" works:**

1. Google's button signs the person in and gives the page an **ID token**: a short text, signed by Google, that says who they are.
2. The React app sends this token to `POST /api/auth/google`.
3. The server checks it with Google's official library: the signature is really Google's, it has not expired, and it was made for **our** Client ID. The browser is never trusted on its own.
4. The server finds the user (by their Google id, or by the same email if they signed up with a password before) or creates a new one.
   Then it returns our normal login token, so from here on Google users and password users work exactly the same way.

### Folder structure

```
food-trail/
├── client/                       React frontend (Vite)
│   └── src/
│       ├── api.js                fetch helper: adds the token, turns errors into messages
│       ├── AuthContext.jsx       who is logged in (shared with every page)
│       ├── pages/                AuthPage, TrailsPage, TrailPage, NotFoundPage
│       └── components/           TrailMap, StopForm, StopList, TrailSummary, PlaceSearch, GoogleButton, ...
├── server/                       Express backend
│   ├── src/
│   │   ├── config/               environment settings and MongoDB connection
│   │   ├── models/               Mongoose models: User, Trail (stops are stored inside the trail)
│   │   ├── validators/           Zod schemas: what a valid request looks like
│   │   ├── middleware/           requireAuth, validate, errorHandler
│   │   ├── controllers/          what each API route does
│   │   ├── routes/               which URL goes to which controller
│   │   ├── services/             routePlanner, schedule, placeSearch, googleAuth (the main logic)
│   │   ├── app.js                builds the Express app
│   │   ├── server.js             connects to MongoDB and starts the server
│   │   ├── seed.js               creates the demo account and its sample trails
│   │   └── demoTrails.json       the sample trails: 41 real food places in 7 cities
│   └── tests/                    automated tests
└── docs/screenshots/
```

### Data model

```
User   { name, email (unique), password (hashed; Google accounts have none), googleId (Google accounts only) }

Trail  { user, title, city, startTime, travelMode, budget,
         stops: [ { name, category, lat, lng, mustTry, cost, minutesToSpend,
                    opensAt, closesAt, visited } ],
         plan:  { kmBefore, kmAfter, plannedAt } }
```

**Why are stops stored inside the trail?** A stop always belongs to exactly one trail. Stops are always
loaded and saved together with their trail, and a trail has at most 15 stops. Keeping them in one document
means one read and one write, with no joins.

---

## API endpoints

All endpoints start with `/api`. Everything except register, the two logins and health needs the header
`Authorization: Bearer <token>`.

| Method | Endpoint                          | What it does                                     |
| ------ | --------------------------------- | ------------------------------------------------ |
| POST   | `/auth/register`                  | Create an account, returns a token               |
| POST   | `/auth/login`                     | Log in, returns a token                          |
| POST   | `/auth/google`                    | Log in or sign up with Google's ID token, returns a token |
| GET    | `/auth/me`                        | The logged-in user                               |
| GET    | `/trails`                         | My trails (short summary of each)                |
| POST   | `/trails`                         | Create a trail                                   |
| GET    | `/trails/:id`                     | One trail with its stops, timeline and totals    |
| PATCH  | `/trails/:id`                     | Edit trail settings                              |
| DELETE | `/trails/:id`                     | Delete a trail                                   |
| POST   | `/trails/:id/stops`               | Add a stop                                       |
| PATCH  | `/trails/:id/stops/:stopId`       | Edit a stop or mark it as visited                |
| DELETE | `/trails/:id/stops/:stopId`       | Remove a stop                                    |
| POST   | `/trails/:id/plan`                | Put the stops in the shortest order and save it  |
| POST   | `/trails/:id/duplicate`           | Copy one of my trails (title + " (copy)", nothing visited, no plan) |
| GET    | `/places/search?q=kayani bakery`  | Search real places by name                       |
| GET    | `/health`                         | Check that the server is running                 |

Every error has the same shape, so the frontend can always show it:

```json
{
  "error": {
    "message": "Please check the highlighted fields",
    "details": [{ "field": "closesAt", "message": "Closing time must be after opening time" }]
  }
}
```

---

## Validation and error handling

| Situation                                  | Status | What the user sees                                          |
| ------------------------------------------ | ------ | ----------------------------------------------------------- |
| A field is missing or wrong                | 400    | A message under each wrong field                            |
| Closing time is before opening time        | 400    | "Closing time must be after opening time"                   |
| More than 15 stops                         | 400    | "A trail can have at most 15 stops"                         |
| Planning with fewer than 2 stops           | 400    | "Add at least 2 stops to plan a route"                      |
| Broken JSON or an invalid id               | 400    | "Request body is not valid JSON" / "Invalid id"             |
| Not logged in, or the token expired        | 401    | Sent back to the login page                                 |
| Wrong email or password                    | 401    | One message for both, so the form does not say which one was wrong |
| Password login on an account made with Google | 401 | "This account uses Google sign-in. Please use "Continue with Google"" |
| Fake or expired Google token               | 401    | "Google sign-in failed. Please try again"                   |
| Someone else's trail                       | 404    | "Trail not found" (we do not reveal that it exists)         |
| Email already registered                   | 409    | "This email is already registered. Try logging in"          |
| Place search service is down               | 502    | "...You can tap the map instead"                            |
| Google sign-in is not set up on the server | 503    | "Google sign-in is not set up on this server" (and the button is hidden) |
| Unexpected server error                    | 500    | A friendly message. The details go only to the server log   |

More safety rules:

- **Only known fields are accepted.** Extra fields are removed. For example, a user cannot change the owner of a trail by sending `"user": "..."`.
- **Every database query includes the logged-in user**, so one user can never read or change another user's trails.
- **Passwords** are hashed with bcrypt and are never sent back in any response.
- **Security headers (Helmet)** allow only the outside services the page really uses: OpenStreetMap map images and
  Google's sign-in script, frame and popup. Other websites are told our domain, never the full page address.
- **In the browser**, forms check required fields and number ranges first, then show the server's message under each field.
  If the server cannot be reached, the user sees "Cannot reach the server".

---

## Setup and installation

### What you need

- **Node.js 22 or newer**
- **MongoDB**: either installed on your computer, or a free cloud database from [MongoDB Atlas](https://www.mongodb.com/atlas)
- Git

### Steps

```bash
# 1. Get the code
git clone https://github.com/priyankabana/food-trail.git
cd food-trail

# 2. Install everything (root tools, server and client)
npm run install:all

# 3. Create the settings file
cp server/.env.example server/.env        # Windows: copy server\.env.example server\.env
#    then open server/.env and set JWT_SECRET to any long random text

# 4. (Optional) Add the demo account and sample trails for 7 cities
npm run seed
```

### Settings (`server/.env`)

| Name             | Example                                    | Meaning                                    |
| ---------------- | ------------------------------------------ | ------------------------------------------ |
| `PORT`           | `5050`                                     | Port of the API                            |
| `MONGO_URI`      | `mongodb://127.0.0.1:27017/food-trail`     | Your MongoDB connection (local or Atlas)   |
| `JWT_SECRET`     | a long random text                         | Used to sign login tokens. Keep it secret  |
| `JWT_EXPIRES_IN` | `7d`                                       | How long a login lasts                     |
| `CLIENT_URL`     | `http://localhost:5173`                    | The frontend address (for CORS)            |
| `GOOGLE_CLIENT_ID` | `1234…apps.googleusercontent.com`        | Optional: turns on "Continue with Google" (see below) |

### Google sign-in (optional)

Without these settings the app works normally; the Google button is simply hidden.

1. In the [Google Cloud Console](https://console.cloud.google.com/), create a project.
2. _APIs & Services_ → _OAuth consent screen_: app name, support email, audience **External**. Google also asks for a home page,
   a privacy policy and terms: the app has public pages for these at `/privacy` and `/terms`. Then **Publish app**
   (otherwise only the test users you list can sign in).
3. _Clients_ → _Create client_ → **Web application**. Under _Authorized JavaScript origins_ add `http://localhost:5173`,
   `http://localhost` and your live address (for example `https://food-trail.onrender.com`).
4. Put the **Client ID** in two places:
   - `server/.env`: `GOOGLE_CLIENT_ID=...` (the server checks Google's tokens with it)
   - `client/.env`: `VITE_GOOGLE_CLIENT_ID=...` (the React app shows the button with it; copy `client/.env.example`)

The Client ID is not a secret (every website with a Google button shows it), and the _client secret_ is not needed.
Vite only gives the browser settings whose names start with `VITE_`, so server secrets such as `JWT_SECRET` can never reach the browser by mistake.

## Running the application

```bash
npm run dev
```

This starts both parts together:

- React app: **http://localhost:5173** ← open this
- API: http://localhost:5050

**Demo login:** `demo@foodtrail.app` / `demo1234`

**Try this:** open _Pune food day_ → click **Plan best route** → see 28.9 km become 8.1 km →
click **+ Add a food spot** → search "Kalyan Bhel" → add it.

### Production build

```bash
npm run build                      # builds the React app into client/dist
NODE_ENV=production npm start      # one server for the API and the app, on http://localhost:5050
```

### Deploying for free (Render + MongoDB Atlas)

The live demo runs on a free [Render](https://render.com) web service with a free [MongoDB Atlas](https://www.mongodb.com/atlas) database.
All Render settings are in [`render.yaml`](render.yaml).

1. **MongoDB Atlas:** create a free cluster and a database user. Under _Network Access_, allow `0.0.0.0/0`
   (Render's free servers do not have a fixed address). Copy the connection string and add the database name
   after `.mongodb.net/`, like this: `...mongodb.net/food-trail?retryWrites=...`
2. **Render:** _New_ → _Blueprint_ → choose this repository → paste the connection string as `MONGO_URI` → _Deploy_.

Render then installs everything, builds the React app and starts one server for the API and the app.
It creates `JWT_SECRET` by itself. The Google Client ID is written in `render.yaml`, because it is public.
The demo account is reset each time the server starts, so every visitor gets the same sample trails to plan.

### Other commands

| Command          | What it does                                  |
| ---------------- | --------------------------------------------- |
| `npm test`       | Runs all automated tests                      |
| `npm run lint`   | Checks the code with ESLint                   |
| `npm run format` | Formats the code with Prettier                |
| `npm run seed`   | Resets the demo account and sample trails     |

---

## Testing

### Automated tests: `npm test`

**53 tests, all passing.** They use a temporary in-memory MongoDB, so they never touch your real data.
(The first run downloads a MongoDB binary once, which can take a minute.)

| Test file                | What it checks                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------ |
| `routePlanner.test.js`   | Distances; "nearest next"; untangling a crossing; every stop kept exactly once; never longer than the original order; **same result as brute force** on small trails |
| `schedule.test.js`       | Arrival and leaving times; waiting for opening time; "closed" warning; walking slower than scooter; a place with no opening hours is always "ok" |
| `auth.test.js`           | Sign-up, password hashing, duplicate email, login, protected routes, broken JSON, unknown routes        |
| `google.test.js`         | Continue with Google: new account, same account next time, joining an existing account with the same email, no password login for Google accounts, fake token, unverified email, missing token, turned off without a Client ID (Google's check is faked) |
| `demoTrails.test.js`     | The sample trails pass the same API and database rules as user input, and planning makes every one of them shorter |
| `trails.test.js`         | Create, read, update and delete for trails and stops; validation; 15-stop limit; planning saves the new order in MongoDB; direction choice by opening times; privacy between users; ignoring fields users may not change; copying a trail (settings and stops copied, nothing visited, no plan, title stays within 60 characters, other users get 404) |
| `places.test.js`         | Place search results and caching, and a 502 when the service is down (the internet call is faked)      |

```
ℹ tests 53
ℹ pass 53
ℹ fail 0
```

### Workflow checks in the browser

These user workflows were checked in Chrome, on desktop and phone screen sizes:

- A logged-out user is sent to the login page
- Wrong password shows an error; signing up with an existing email shows an error
- A new user signs up, sees the empty state and creates a trail
- "Plan best route" is disabled with fewer than 2 spots
- Saving a spot without a location shows "Choose where the place is"
- Closing time before opening time shows the server's error under the field
- The demo trail shows 28.9 km and a "closed" warning; after planning it shows 8.1 km and no warning
- Searching "Kalyan Bhel" finds the place, adds it, and clears the old plan
- Ticking "Visited" updates the progress
- Opening a trail that does not exist shows "Trail not found"
- The "Continue with Google" button loads on the login and sign-up pages (on the computer and on the live site), and the security headers block nothing
- The privacy policy and terms pages open without logging in
- No unexpected errors in the browser console

### Bugs found and fixed during development

| #   | Problem                                                                                                                                                 | Fix                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 1   | The API could not start on port 5000 on a Mac: macOS uses that port for AirPlay Receiver.                                                                | Moved the API to port **5050**.                                                                       |
| 2   | When place search was down, users saw "Something went wrong" instead of the helpful 502 message. The error handler hid the message of **every** 5xx error. | Now only unexpected crashes get the generic message. Found by a test in `places.test.js`.              |
| 3   | A test for "untangling" failed even though the planner was right. The test assumed that 0.01° north and 0.01° east are the same distance. They are not: east-west degrees get shorter away from the equator (1.05 km vs 1.11 km in Pune). | Fixed the test's expectation, not the planner.                                                         |
| 4   | A route and its reverse are equally long, and the first version picked one direction by chance. One direction could reach a bakery after it closed.       | The planner now picks the direction that fits the opening times better. A test covers it.             |
| 5   | Editing only a spot's name cleared the planned route, because the edit form always sends the location again.                                            | The plan is now cleared only if the location really changed (Mongoose `isModified`). A test covers it. |
| 6   | After planning, the "You save 20.8 km" message showed twice (a notice and the summary box).                                                              | Removed the duplicate notice.                                                                         |

---

## Screenshots

| Log in | My trails |
| --- | --- |
| ![Login](docs/screenshots/login.png) | ![My trails](docs/screenshots/trails.png) |

| Before planning (28.9 km, one place closed) | After planning (8.1 km) |
| --- | --- |
| ![Before planning](docs/screenshots/before-plan.jpg) | ![After planning](docs/screenshots/after-plan.jpg) |

| Searching a real place | Validation message from the server |
| --- | --- |
| ![Place search](docs/screenshots/search.jpg) | ![Validation](docs/screenshots/validation.jpg) |

| On a phone |
| --- |
| <img src="docs/screenshots/mobile.jpg" alt="Phone view" width="320" /> |

---

## Known limitations

- **Straight-line distances.** Distances are measured in a straight line, not along real roads. Travel times use average city speeds, so they are estimates.
- **One opening time window per day.** Places that are open past midnight (for example 20:00 to 02:00), or that close for a break in the afternoon, cannot be entered yet.
- **The order is chosen for distance only.** Opening times decide the direction of the route, but they do not change the order itself.
- **Up to 15 spots per trail.** For small trails the planner always finds the shortest route (checked against brute force). For bigger trails it finds a very good route, but this is not guaranteed to be the perfect one.
- **Place search depends on a free service.** It allows about one search per second, and it may not know very small eateries. You can always tap the map instead.
- **Fixed currency (₹)** and **one-day trails only.**
- **The login token is kept in localStorage.** This keeps the code simple. An httpOnly cookie would be safer against script injection.
- **No password reset or email verification.** One side effect: if someone signs up with another person's email,
  and the real owner later uses "Continue with Google", both end up in the same account. Verifying emails at sign-up would fix this.

## Ideas for the future

- Real road distances and travel times (for example with OSRM)
- Use opening times inside the planner itself, not just to choose the direction
- Share a trail with friends using a link
- Opening hours past midnight, and more than one time window per day

---

## AI development experience (Code0)

I used the **Code0** VS Code extension (version 2.3.5) for the three tasks below. Getting it to run took some debugging first.

### 0. Getting Code0 to run

- **Problem 1:** my first prompt failed with `API Error: 400`. The command-line engine Code0 runs on my Mac (version 2.1.94)
  was too old for its AI model (version 2.1.280 or newer was needed). Updating it with Homebrew did not work, because Homebrew
  first needed newer Xcode Command Line Tools.
- **Fix:** Code0 has a `code0.providerPaths` setting. Pointing it at a newer copy of the engine that was already on my Mac
  (2.1.353) fixed it straight away, without restarting VS Code.
- **Problem 2:** in a new VS Code window, Code0 said it could not find `planBestRoute` because **no folder was open**. It did not
  guess: it listed where it had searched and only described how such functions usually work. Opening the project folder fixed it.
  Once it also said its tools were "still connecting"; pressing **Retry** a few seconds later worked.

### 1. Understanding the route planner

- **What I asked Code0:** _"Explain step by step how planBestRoute in server/src/services/routePlanner.js works. Why is the
  planned route never longer than the original order? What does the "untangle" step do?"_
- **How it helped:** it read `routePlanner.js` and `trailController.js` and explained each step with line numbers: my own order
  (untangled) is always one candidate, plus a "nearest next" route from every starting stop; each candidate is untangled with
  2-opt, and the shortest one wins. The guarantee comes from two facts: untangle only accepts a strictly shorter route, and the
  untangled original order is always one of the candidates. It also pointed to the test that checks this, and noted the cost
  (about n³ steps per pass, fine for 15 stops).
- **Checked:** its explanation matches [How the route planning works](#how-the-route-planning-works) above. It also noticed an
  accidental space at the top of `routePlanner.js`, which was removed afterwards.
- **Outcome:** a clear explanation of why "Plan best route" can never make a trail longer.

### 2. Writing an extra test

- **What I asked Code0:** _"Add a test to server/tests/schedule.test.js: a stop with empty opensAt and closesAt must always get
  status 'ok', even when you arrive late at night. Follow the style of the existing tests, then run npm test."_
- **How it helped:** it read the schedule code and the existing tests, then added the test next to the "already closed" test,
  using the file's own `stop()` helper. The test arrives at 23:45 and checks: status "ok", no waiting time, no warning note.
- **Checked:** `npm test` passed (50 tests at that point). Code0 also pointed out a limit of its own test: if someone removed
  the empty-time checks in `schedule.js`, `toMinutes('')` would give `NaN`, every comparison with `NaN` is false, so the status
  would still be "ok" and the test would still pass. The test does catch the more likely bug of reading an empty time as midnight.
- **Outcome:** one more test, 50 passing.

### 3. Adding a new API endpoint

- **What I asked Code0:** _"Add POST /api/trails/:id/duplicate that copies one of my trails: same settings and stops,
  title + " (copy)" (keep the title within 60 characters), every stop not visited, plan cleared. Use findMyTrail so users can
  only copy their own trails. Add tests in server/tests/trails.test.js, including that another user gets 404. Then run npm test."_
- **How it helped:** because this is a new feature, Code0 first wrote a plan and **waited for my approval** in its panel. After
  I approved it, it added `duplicateTrail` to `trailController.js`, the route in `trailRoutes.js`, and three tests: the copy
  keeps the settings and stop order, resets "visited", gets new stop ids and no plan, and the original stays unchanged; a
  60-character title still fits; another user gets 404 and nothing is created. It then committed the work
  (with a "Co-authored-by: Code-Zero" line).
- **Checked:** the plan only allowed `npm test`, so Code0 did not run the linter. It changed its own code to avoid an
  unused-variable lint error instead. Afterwards `npm run lint`, Prettier and all 53 tests pass.
- **Outcome:** a working `POST /api/trails/:id/duplicate` with 3 tests; 53 tests passing.

### What I noticed about working with Code0

- **It needs the code in front of it.** With no folder open it refused to guess, which is the right behaviour.
- **Line numbers make it easy to check.** Every claim pointed to a real line, so I could compare it with the code.
- **Plan first, then code.** For the new endpoint I could read and approve the plan before any file changed.
- **It is honest about limits,** for example the `NaN` case in its own test, but it only runs what the plan allows,
  so checking lint, formatting and the full test suite afterwards is still my job.

---

## License

[MIT](LICENSE)
