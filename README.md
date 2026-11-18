# All in One Hotel

A hotel website for a (fictional) hotel in Lakeside, Pokhara, where guests can book a room, an adventure
or a meal in one place. It is a redesign of the front end of my BSc final-year project
([7sem-project](https://github.com/subarna007/7sem-project), PHP and MySQL).

**Live demo:** [subarna007.github.io/personalwebsite/projects/hotel](https://subarna007.github.io/personalwebsite/projects/hotel/)

## What you can do

- **Search rooms** by dates, number of guests and room type, then filter by price and amenities and sort the results.
- **See live availability**: each room type has a fixed number of rooms, and bookings for overlapping dates reduce what is left.
- **Book** a room (with extras such as breakfast and airport pick-up), an adventure or a package, with a running price summary.
- **Order food** from the menu, searchable and grouped by category, with a cart.
- **See and cancel your bookings** under *My bookings*.

This is a front-end demo: bookings are stored in your browser (localStorage), no email is sent and no payment is taken.

## How it is built

Plain HTML, CSS and JavaScript, no framework and no build step.

| File | Contents |
|---|---|
| `index.html` | Page shell: header, footer, booking panel |
| `styles.css` | Layout and styles (responsive down to phone width) |
| `data.js` | Rooms, adventures, menu, packages and prices |
| `app.js` | Hash-based routing, search and filters, availability, booking and order flows |

Run it by opening `index.html`, or serve the folder with `python -m http.server`.

## Screenshots

![Home page](screenshot-home.png)
![Dining](screenshot-dining.png)
