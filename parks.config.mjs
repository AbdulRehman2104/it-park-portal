// Everything you would normally want to change about the portal is in this file.
// After a change:  npm run build
export default {
  // The one address of the whole site, for example 'https://itpark.example.com'. Used for link previews and the sitemap.
  url: 'https://tour.hubitstudio.com',
  // Folder the site lives in: '/' for a domain or subdomain, '/repo-name/' for name.github.io/repo-name/
  base: '/',

  // Until 2026-12-31 the address above showed this tour alone. Old links to its rooms (address/#room) still lead there.
  oldLinks: 'it-park-01',

  title: 'Explore Our IT Parks in 3D',
  subtitle: 'Step Inside the Future of Technology, Innovation & Learning.',

  parks: [
    {
      slug: 'it-park-01',                                       // its address:  /it-park-01/
      label: 'IT Park 01',
      short: 'Ibn-e-Adam',
      name: 'Ibn-e-Adam IT Park',
      place: 'Karachi, Pakistan',
      text: 'A vertical campus of four floors: vocational labs, training halls, Techno Kids and the IT Park, stacked behind one glass front.',
      // The finished website of the tour: a folder on this computer, and the same folder in its GitHub repository (used by the automatic deployment)
      local: '../ibn adam tour/docs',
      repo: 'AbdulRehman2104/ibn-e-adam-tour',
      web: 'docs',
      // Rooms on the homepage. "room" is the id of the place in the tour, "img" a picture in src/img
      rooms: [
        { room: '2f-garden-lounge', img: 'room-it-park-01-garden-lounge', wide: true, alt: 'Garden Lounge with an armchair on green carpet beside a glass wall over the city at dusk' },
        { room: '2f-auditorium', img: 'room-it-park-01-auditorium', alt: 'Auditorium with rows of grey seats under ring lights' },
        { room: '2f-green-corridor', img: 'room-it-park-01-green-corridor', alt: 'Corridor with a curved, lit planter full of tall plants' },
        { room: '3f-lobby', img: 'room-it-park-01-lobby', wide: true, alt: 'Techno Kids lobby with the neon sign The future is yours to create' },
      ],
    },
    {
      slug: 'it-park-02',
      label: 'IT Park 02',
      short: 'Naya Nazimabad',
      name: 'Naya Nazimabad IT Park',
      place: 'Karachi, Pakistan',
      text: 'A wide, low campus around an indoor garden, with a full auditorium, a library, a conference room and computer labs. See it by day and by night.',
      local: '../NAYA NAZIMABAD tour/docs',
      repo: 'AbdulRehman2104/naya-nazimabad-tour',
      web: 'docs',
      rooms: [
        { room: 'o-entrance-night', img: 'room-it-park-02-entrance-night', wide: true, alt: 'Main entrance at night, ribbed walls lit from below' },
        { room: '1f-library', img: 'room-it-park-02-library', alt: 'Library with lit wooden shelves around a small round table' },
        { room: 'g-garden', img: 'room-it-park-02-garden', alt: 'Indoor garden with trees and white pebbles beside the marble stairs' },
        { room: 'g-auditorium', img: 'room-it-park-02-auditorium', wide: true, alt: 'Auditorium stage with a large white screen' },
      ],
    },
    {
      slug: 'it-park-03',
      label: 'IT Park 03',
      short: 'Zaitoon Ashraf',
      name: 'Zaitoon Ashraf IT Park',
      place: 'Karachi, Pakistan',
      text: 'Three floors behind a wide glass front: a prayer hall at street level, an open bootcamp area around a lounge tree, and a large lab with its own play area. The building overview opens any floor in 3D.',
      local: '../ZAITOON ASHRAF IT PARK/docs',
      repo: 'AbdulRehman2104/zaitoon-ashraf-tour',
      web: 'docs',
      rooms: [
        { room: '1f-tree-lounge', img: 'room-it-park-03-tree-lounge', alt: 'Lounge with a round sofa built around a green tree, under white ceiling slats' },
        { room: '2f-lab-back', img: 'room-it-park-03-lab', alt: 'Large lab with rows of seats facing two white screens' },
        { room: '1f-conference', img: 'room-it-park-03-conference', alt: 'Conference room with a lit world map on a dark wooden wall' },
        { room: '2f-play', img: 'room-it-park-03-play-area', alt: 'Play area with a round orange seat in the wall under the hanging letters PLAY' },
      ],
    },
  ],
};
