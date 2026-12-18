/**
 * Projects content model — single source for the /projects/ index cards and every case page.
 *
 * To add a project: append an entry here, create projects/<slug>/index.html from an existing
 * case page shell (it only sets data-project="<slug>"), and put images under projects/assets/.
 * Optional fields render only when present: hero; features (sections with heading, body, quote, facts,
 * grid, variant, and images with caption, label, shape); moves (+ movesHeading, movesFirst); model;
 * sheets + pdf; link ({ href, label }, shown after the features); outcome (string or paragraphs, + outcomeHeading).
 * Entries with `href` instead of a case page (e.g. the art site) link out and need no shell.
 *
 * Public file: never put addresses, owner names, phone numbers or other private detail here.
 */
window.WY_PROJECTS = [
  {
    slug: 'connecticut-cottage',
    title: 'Friday Cottage',
    location: 'Sharon, Connecticut',
    year: '2021',
    type: 'New house · Built',
    headline: 'A weekend house designed for the Sharon historic district.',
    summary: [
      'In 2019, we purchased a modest 1950s cottage on what is arguably one of the most beautiful streets in Litchfield County, Connecticut. Our intention was to renovate the 1,300-square-foot house as a weekend retreat from New York City. Although the house itself had little architectural merit, with seven-foot ceilings and rather uninspired proportions, its setting in the Connecticut countryside, surrounded by distinguished historic houses, was difficult to resist.',
      'For me, the project offered an opportunity to put a lifelong interest in historic architecture into practice. My ambition was to create a house that felt appropriate to its surroundings, drawing on the architectural traditions of the region to produce something that might plausibly have stood there for the past 150 years.',
      'We initially explored a substantial renovation of the existing structure. However, it soon became apparent that some of our basic requirements, particularly more generous ceiling heights, would be difficult and costly to achieve within the original building. Because I was undertaking the design myself, I had the freedom to explore numerous alternatives without the usual constraints of a conventional architect-client relationship. Several schemes would have substantially improved the house, but each required compromises that ultimately made renovation difficult to justify.',
      'The decision to build anew was driven by a combination of practical requirements: additional living space, higher ceilings, and my particular insistence on a wood-burning fireplace. Although the property was within a designated historic district, the existing house was not itself historic, making replacement a possibility, subject to approval by the Historic District Commission.',
      'The site presented another set of challenges. A stream running along the rear of the property placed much of the land under the jurisdiction of the Wetlands Commission. Together with local zoning and setback requirements, the resulting restrictions effectively prevented us from expanding the building’s footprint on three sides.',
      'These constraints ultimately informed the design. Rather than extending outward, I developed a scheme that introduced a full basement and a complete second story in place of the original one-and-a-half-story structure. This allowed us to achieve the additional square footage and more generous interior proportions we wanted while working largely within the existing footprint.',
      'For the architectural language, I turned to the vernacular Greek Revival that spread through rural New England in the nineteenth century, much of it built by local carpenters working from pattern books such as Asher Benjamin’s. The style suited both the budget and the scale of the house; its proportions and restrained detailing lend a compact building a sense of occasion. The front is symmetrical, with corner pilasters, frieze windows beneath the eaves and a carefully detailed entry. The materials are natural throughout: cedar siding and trim, wood windows, soapstone counters on custom kitchen cabinets, and a tumbled brick chimney on the living room’s outside wall serving the wood-burning fireplace.',
      'I drafted the complete set of design documents in AutoCAD: plans, exterior and interior elevations, trim and entry details, kitchen drawings, and schedules for every window, door, finish, outlet and light fixture. Both commissions approved the design, a licensed engineer stamped the drawings, and the house was built.'
    ],
    facts: [
      { label: 'Role', value: 'Designer' },
      { label: 'Approvals', value: 'Historic district commission, wetlands commission, engineer’s stamp' },
      { label: 'Status', value: 'Built' },
      { label: 'Drawings', value: '14-sheet set, renderings, 3D model' }
    ],
    card: {
      src: '../projects/assets/images/sharon-thumb-900.jpg',
      srcset: '../projects/assets/images/sharon-thumb-900.jpg 900w, ../projects/assets/images/sharon-thumb-1536.jpg 1536w',
      alt: 'The Sharon house: white clapboard Greek Revival with a brick chimney, set in a meadow'
    },
    hero: {
      src: '../assets/images/sharon-thumb-1536.jpg',
      srcset: '../assets/images/sharon-thumb-900.jpg 900w, ../assets/images/sharon-thumb-1536.jpg 1536w',
      alt: 'Rendering of the front of the house: white clapboard, corner pilasters, frieze windows and a brick chimney, set in a meadow',
      caption: 'Rendering, front elevation'
    },
    model: {
      href: 'model/',
      embed: true,
      image: '../assets/images/sharon-model-exploded.jpg',
      alt: 'Exploded 3D model of the house showing basement, first floor, second floor and roof separated',
      caption: 'A 3D model built from the drawings. Drag to rotate it here, or open it full screen to separate the floors, view one level at a time, and zoom.'
    },
    moves: [
      { title: 'Fits the historic district', body: 'Vernacular Greek Revival proportions, trim and materials that match the older houses of Litchfield County: corner pilasters, frieze windows and a detailed entry.' },
      { title: 'Three levels on the original footprint', body: 'Regulations limited the house to the existing footprint, so the plan rises across three levels, with retaining walls for the change in grade.' },
      { title: 'Drawn for construction', body: 'A complete AutoCAD set covers plans, elevations, trim and entry details and the kitchen, with schedules for windows, doors, finishes, power and lighting.' }
    ],
    sheets: [
      { src: '../assets/sheets/connecticut-cottage-renderings.jpg', full: '../assets/sheets/connecticut-cottage-renderings.jpg', label: 'Renderings', title: 'Four elevations, rendered' },
      { src: '../assets/sheets/connecticut-cottage-04.jpg', full: '../assets/sheets/connecticut-cottage-04.svg', label: 'A-201', title: 'Front and right elevations' },
      { src: '../assets/sheets/connecticut-cottage-02.jpg', full: '../assets/sheets/connecticut-cottage-02.svg', label: 'A-102', title: 'First floor plan' },
      { src: '../assets/sheets/connecticut-cottage-06.jpg', full: '../assets/sheets/connecticut-cottage-06.svg', label: 'A-203', title: 'Trim detail' },
      { src: '../assets/sheets/connecticut-cottage-08.jpg', full: '../assets/sheets/connecticut-cottage-08.svg', label: 'A-401', title: 'Kitchen plan and elevations' },
      { src: '../assets/sheets/connecticut-cottage-11.jpg', full: '../assets/sheets/connecticut-cottage-11.svg', label: 'A-601', title: 'Window and door schedule' }
    ],
    pdf: { href: '../assets/pdfs/connecticut-cottage.pdf', label: 'Full drawing set', meta: '14 sheets · PDF · 5.8 MB' }
  },
  {
    slug: 'rome-renovation',
    title: 'Historic Renovation',
    location: 'Rome, Georgia',
    year: '',
    type: 'Renovation & expansion',
    headline: 'Reviving Our 1890 Georgia Cottage',
    summary: [
      'In 2021, Stanton and I were living in New York City, but spending most of our time upstate, waiting for the endless waves of COVID-19 to pass. Feeling restless and cut off, we decided to look for an outpost near my family in Rome, Georgia, a mid-sized town in the foothills of the Appalachian Mountains.',
      'Even without family ties, I could make a strong case for Rome and its uniquely beautiful downtown. Sitting at the confluence of two rivers and surrounded by tall hills, the town pairs late 19th-century architecture with mountain views. Broad Street—Rome’s Main Street—is squeezed between the Oostanaula River and steep hills crowned by a historic neighborhood. The steepest, Neely Hill, serves as the pedestal for a post-Civil War water tower later fitted with massive clocks; over the other side lies the Etowah River. Perched between the two is the appropriately named “Between the Rivers” historic district—the real basis for my argument.',
      'Choosing a neighborhood was easy; snagging a house in the late-pandemic market was another story. We began by writing to the owners of off-market houses—for one, we even sent flowers. No luck. Finally, Zillow alerted us to a newly listed 1890s house on the slope of Neely Hill, just below the clocktower. We arranged a FaceTime tour with our realtor and submitted an offer from New York. By the time we saw it in person and grasped the scale of the work required, it was already ours.',
      'As I had done in Connecticut, I planned a full overhaul—from core systems to layout and architectural design. Working in AutoCAD, I measured and documented as-built conditions to understand the existing structure, then reconfigured the floor plans for our modern lifestyle—which unfortunately does not feature a live-in maid, but does demand proper closets, generous bathrooms, and an EV charger. Once the floor plans were (mostly) locked, I drew the elevations. Almost everything needed attention, from core systems—the wood roof, knob-and-tube electrical, nonexistent HVAC—to the outdated layout and an incredible courtyard encased in cement.',
      'Because the house sits on a ledge cut into Neely Hill, that level courtyard was achieved with a soaring retaining wall, making it feel like a private outdoor room. Looking past the sad wall-to-wall pavement, it was an appealing space for entertaining, but it lacked a logical connection to the house. Originally, a long central hallway ran from the front entrance straight to the courtyard. Somewhere along the way, the back end was walled off for a makeshift laundry room opening onto a small kitchen—clearly designed for a maid, with its own exterior-access lavatory tucked behind a butler’s pantry and powder room.'
    ],
    // Drawing shown in the intro directly after summary[after] (0-based), with the same zoom viewer as gallery figures.
    summaryFigure: {
      after: 1,
      src: '../assets/images/rome-site-section-v11.webp',
      drawing: 'site-section',
      alt: 'Site section from the side street to the city clock tower. The ground rises about 60 feet from the street, past the house and its retaining walls, to the clock tower, which stands at 694 feet and rises to 798 feet.',
      caption: 'Site section to the clock tower, seen from the side street. True scale.'
    },
    // rome-renovation.js moves the facts up to follow summary[0].
    facts: [
      { label: 'Matt’s role', value: 'Architecture & Design' },
      { label: 'Existing house', value: '1890s, about 2,500 sq ft' },
      { label: 'Scope', value: 'Kitchen, laundry, bathrooms, closets and piazza' },
      { label: 'Software', value: 'AutoCAD' },
      { label: 'Documentation', value: 'Floor plans and elevations, detail drawings, renderings' }
    ],
    card: {
      src: '../projects/assets/images/rome-house-card-900.webp',
      srcset: '../projects/assets/images/rome-house-card-900.webp 900w, ../projects/assets/images/rome-house-card-1536.webp 1536w',
      alt: 'The Rome house: gray shingle with steep gables, below the city clock tower'
    },
    hero: {
      src: '../assets/images/rome-house-street-1536.webp',
      srcset: '../assets/images/rome-house-street-900.webp 900w, ../assets/images/rome-house-street-1536.webp 1536w',
      alt: 'Photo of the house from the street: gray shingle walls, a dormered cedar-shake roof and an arched front door, with the brick and white clock tower behind',
      caption: 'The town’s historic clock tower rises behind our house.'
    },
    features: [
      {
        heading: 'First floor plans, before and after',
        // rome-renovation.js moves the text below the plan.
        textAfter: true,
        body: 'Downstairs, we relocated the kitchen to a generous room that was likely an original parlor, adding a new mudroom, pantry, and laundry. That let us unblock the central hall, restore courtyard access, and extend the hallway outside into a covered porch opening onto an entertaining space with a new wood-burning fireplace. To replace the concrete, we hired a landscaper to create something organic and a bit wild—what you’d imagine in a shady Deep South courtyard.',
        images: [
          {
            // Drawn from the AutoCAD file by tools/rome-plans/export.mjs; rome-renovation.js adds the state tabs.
            src: '../assets/plans/rome-first-floor-v7.svg',
            shape: 'plan',
            alt: 'Proposed first-floor plan, with new construction in green: a kitchen at front left with a peninsula, a laundry room behind it with two pocket doors, an entry from the side porch that opens to the kitchen, new powder-room fixtures, and the piazza with its fireplace on the courtyard, below the retaining wall',
            plan: {
              initial: 'proposed',
              states: [
                {
                  id: 'existing',
                  label: 'Existing',
                  alt: 'Existing first-floor plan: the entry hall and main stair at center, the parlor at front left, the dining room at front right, the original kitchen at back right near the powder room and rear entry, and the garage wing and side porch at left, with the courtyard to the rear'
                },
                {
                  id: 'changes',
                  label: 'Changes',
                  alt: 'Demolition plan, with removals dashed in terracotta: the wall between the garage and its storage room, part of the wall behind the new kitchen, three doors, the casework in the original kitchen, and the fixtures in the powder room and the storage room'
                },
                {
                  id: 'proposed',
                  label: 'Proposed',
                  alt: 'Proposed first-floor plan, with new construction in green: a kitchen at front left with a peninsula, a laundry room behind it with two pocket doors, an entry from the side porch that opens to the kitchen, new powder-room fixtures, and the piazza with its fireplace on the courtyard'
                }
              ],
              legend: { existing: 'Existing walls', removed: 'Removed', new: 'New construction' }
            }
          }
        ]
      },
      {
        heading: 'Kitchen',
        body: 'These interior elevations show an early kitchen design, prior to relocating the laundry downstairs and adding a mudroom entry.',
        // rome-renovation.js groups the images into one panel per entry in panels (by each image's panel index):
        // a heading, the elevations, then the rendering beside the plan.
        panels: ['Initial Kitchen Design', 'Updated Kitchen Design'],
        images: [
          {
            src: '../assets/images/rome-kitchen-elevations-2021.webp',
            alt: 'Rendered elevations of the initial kitchen: glass-front cabinetry beside an arched opening, a double window, the range wall with its two refrigeration columns and black Dutch door, and the fireplace wall with open shelving',
            caption: 'Rendered elevations of the initial kitchen design.',
            panel: 0,
            role: 'elevations'
          },
          {
            src: '../assets/images/rome-kitchen-view.jpg',
            alt: 'Perspective rendering of the kitchen: four stools at a marble-topped island, the range between two tall refrigeration columns, a tall window at left and a black glazed door with a transom at right',
            panel: 0,
            role: 'rendering'
          },
          {
            src: '../assets/images/rome-kitchen-plan-2021-v2.webp',
            alt: 'Kitchen plan from the 2021 drawing set: a freestanding island with a sink and dishwasher in the middle of the room, the range between two refrigeration columns on the side-porch wall, and elevation callouts',
            caption: 'Plan view. View A4 left; A2 right.',
            panel: 0,
            role: 'plan'
          },
          {
            src: '../assets/images/rome-kitchen-elevations-2022.webp',
            alt: 'Kitchen elevations and details from the 2022 design: the fireplace wall, the range wall with its arched opening, the laundry wall, the refrigeration wall with the Dutch door, four island elevations and a cabinet profile',
            caption: 'The final kitchen design gives space over to a new mudroom and laundry.',
            panel: 1,
            role: 'elevations'
          },
          {
            src: '../assets/images/rome-kitchen-2022-b.webp',
            alt: 'Concept rendering of the kitchen from the entry hall: a side window, the refrigerator and glass-front cabinets on the far wall, the peninsula with its sink, the opening to the side entry and the laundry pocket door',
            panel: 1,
            role: 'rendering'
          },
          {
            src: '../assets/images/rome-kitchen-plan-2022-v2.webp',
            alt: 'Kitchen plan from the 2022 design: a sink peninsula fixed to the rear wall, the range on the side wall, refrigeration opposite, and the new laundry room and mudroom behind with pocket doors, with elevation callouts',
            caption: 'Updated kitchen plan',
            panel: 1,
            role: 'plan'
          }
        ]
      },
      {
        heading: 'The courtyard',
        images: [
          {
            compare: {
              before: {
                src: '../assets/images/rome-courtyard-2021-v4-1600.webp',
                srcset: '../assets/images/rome-courtyard-2021-v4-900.webp 900w, ../assets/images/rome-courtyard-2021-v4-1600.webp 1600w',
                alt: 'The rear courtyard in 2021: brown shingle house, rear entry under a shed roof, concrete paving and a garage wing at right',
                label: '2021'
              },
              after: {
                src: '../assets/images/rome-courtyard-proposed-v3-1600.webp',
                srcset: '../assets/images/rome-courtyard-proposed-v3-900.webp 900w, ../assets/images/rome-courtyard-proposed-v3-1600.webp 1600w',
                alt: 'Concept rendering of the same view: a columned piazza with a lit brick fireplace and standing-seam roof, an exterior brick chimney on the gable, a Greek-key parapet and lattice railing at the rear entry, and a loosely planted walled garden with stone paths',
                label: 'Designed'
              },
              width: 2048,
              height: 1536
            },
            caption: 'The courtyard before, and as designed.'
          },
          {
            compare: {
              before: {
                src: '../assets/images/rome-gate-2021-v2-1600.webp',
                srcset: '../assets/images/rome-gate-2021-v2-900.webp 900w, ../assets/images/rome-gate-2021-v2-1600.webp 1600w',
                alt: 'The courtyard in 2021 looking west: garage wing with two doors, a painted mural wall and the driveway gate',
                label: '2021'
              },
              after: {
                src: '../assets/images/rome-gate-proposed-v2-1600.webp',
                srcset: '../assets/images/rome-gate-proposed-v2-900.webp 900w, ../assets/images/rome-gate-proposed-v2-1600.webp 1600w',
                alt: 'Concept rendering from the new piazza: columns and exposed rafters over a set dining table, the west wing beyond, and a stone path past planters to the driveway gate, with vines on the courtyard wall',
                label: 'Designed'
              },
              width: 2048,
              height: 1536
            },
            caption: 'Looking toward the driveway gate from the piazza corner, before and as designed.'
          }
        ]
      },
      {
        heading: 'Second floor plans',
        body: 'Upstairs, we reallocated the footprint for our two-person household, keeping three bedrooms in an entirely new arrangement: two former bedrooms became a single primary suite, with two smaller bedrooms and an expanded guest bath across the stair hall.',
        images: [
          {
            // Drawn from the AutoCAD file by tools/rome-plans/export.mjs; rome-renovation.js adds the state tabs.
            src: '../assets/plans/rome-second-floor-v3.svg',
            shape: 'plan',
            alt: 'Proposed second-floor plan, with new construction in green: a primary bath in the rear room at upper right, with a vanity, a toilet, a shower and two closets before the fireplace; a reworked guest bath with a separate toilet room; and a new closet wall between the two bedrooms at left',
            plan: {
              initial: 'proposed',
              states: [
                {
                  id: 'existing',
                  label: 'Existing',
                  alt: 'Existing second-floor plan: the stair landing and hallway at center, a bedroom at back left, small rooms and closets at front left, a bathroom with a tub at front center, a large room with a fireplace at back right and the primary bedroom with a fireplace at front right'
                },
                {
                  id: 'changes',
                  label: 'Changes',
                  alt: 'Demolition plan, with removals dashed in terracotta: the partitions and small rooms at front left, the walls and fixtures of the bathroom at front center, a small closet in the back right room and two doors'
                },
                {
                  id: 'proposed',
                  label: 'Proposed',
                  alt: 'Proposed second-floor plan, with new construction in green: a primary bath in the rear room at upper right, with a vanity, a toilet, a shower and two closets before the fireplace; a reworked guest bath with a separate toilet room; and a new closet wall between the two bedrooms at left'
                }
              ],
              legend: { existing: 'Existing walls', removed: 'Removed', new: 'New construction' }
            }
          },
          {
            src: '../assets/images/rome-guest-bath-elevations-2022.webp',
            alt: 'Guest bath elevations: a pedestal sink with a recessed medicine cabinet, in-wall storage behind a jib door, the toilet room, a glass shower door and the window walls'
          }
        ]
      },
      {
        heading: 'The street front',
        body: [
          'Because the house sits in a protected historic district, altering any exterior within sight of a public road is difficult. The enclosed courtyard provided a shielded view where the footprint could expand.',
          'For the exterior finishes, we specified materials beyond the district’s standards. Cedar shakes on the roof, for example, create a more historic look and a greater sense of quality.'
        ],
        // rome-renovation.js sets the two drawings side by side with one shared caption.
        pairCaption: 'Landscape design concept; Nick Lawrence, RLA Landscape Architect',
        images: [
          {
            src: '../assets/images/rome-landscape-plan-1600.webp',
            alt: 'Hand-drawn landscape plan of the front yard: a curving walk from the street to the porch steps, a retaining wall with a screen fence, groundcover beds, shade trees, stepping stones and a row of ornamental trees along the side lawn'
          },
          {
            src: '../assets/images/rome-landscape-sketch-1600.webp',
            alt: 'Hand-drawn perspective sketch: a curved retaining wall above the sloped yard and walk, with a screen fence and a hedge on top, groundcover and a shade tree at right'
          }
        ]
      }
    ],
    sheets: [
      { src: '../assets/sheets/rome-renovation-01.jpg', full: '../assets/sheets/rome-renovation-01.svg', label: 'A101', title: 'Existing conditions, as built' },
      { src: '../assets/sheets/rome-renovation-02.jpg', full: '../assets/sheets/rome-renovation-02.svg', label: 'A102', title: 'First floor demolition and new work (v1)' },
      { src: '../assets/sheets/rome-renovation-03.jpg', full: '../assets/sheets/rome-renovation-03.svg', label: 'A102', title: 'Second floor demolition and new work (v2)' },
      { src: '../assets/sheets/rome-renovation-04.jpg', full: '../assets/sheets/rome-renovation-04.svg', label: 'A104', title: 'First floor plan' },
      { src: '../assets/sheets/rome-renovation-05.jpg', full: '../assets/sheets/rome-renovation-05.svg', label: 'A105', title: 'Second floor plan' },
      { src: '../assets/sheets/rome-renovation-11.jpg', full: '../assets/sheets/rome-renovation-11.svg', label: '2022', title: 'Second floor plan, 2022 revision' },
      { src: '../assets/sheets/rome-renovation-06.jpg', full: '../assets/sheets/rome-renovation-06.svg', label: 'A201', title: 'Rear porch addition, elevations' },
      { src: '../assets/sheets/rome-renovation-07.jpg', full: '../assets/sheets/rome-renovation-07.svg', label: 'A202', title: 'Kitchen elevations and details (v1, 2021)' },
      { src: '../assets/sheets/rome-renovation-12.jpg', full: '../assets/sheets/rome-renovation-12.svg', label: 'A202', title: 'Kitchen elevations and details (v2, 2022)' },
      { src: '../assets/sheets/rome-renovation-08.jpg', full: '../assets/sheets/rome-renovation-08.svg', label: 'A203', title: 'Primary bath' },
      { src: '../assets/sheets/rome-renovation-09.jpg', full: '../assets/sheets/rome-renovation-09.svg', label: 'A204', title: 'Guest bath' },
      { src: '../assets/sheets/rome-renovation-10.jpg', full: '../assets/sheets/rome-renovation-10.svg', label: 'V101', title: 'Site plan' }
    ],
    outcomeHeading: 'Reflection',
    outcome: 'I completed the design as a full AutoCAD set: survey, demolition and proposed plans, elevations and details, drawn to standard conventions. Much of the work was replanning, as an 1890s layout organized around a staff kitchen is reworked for a family kitchen, a laundry room and full-size bathrooms. The detailing stays traditional, from the kitchen casework and marble to the piazza’s Doric columns and Roman-lattice rail and the cedar shake roof. Outside, the design turns a fully paved yard below the high retaining wall into an outdoor room.'
  },
  {
    slug: 'artwork',
    href: 'https://art.weaver-yuwono.com/',
    title: 'Original Artworks',
    location: 'art.weaver-yuwono.com',
    year: '',
    type: 'Online gallery',
    headline: 'A gallery of my drawings and paintings.',
    card: {
      src: '../projects/assets/images/art-ionic-capital-800.jpg',
      srcset: '../projects/assets/images/art-ionic-capital-800.jpg 800w, ../projects/assets/images/art-ionic-capital-1370.jpg 1370w',
      alt: 'Framed ink and wash drawing of an Ionic capital with its volute and egg-and-dart moulding'
    }
  },
  {
    slug: 'andover-trask',
    title: 'Andover Trask',
    location: 'Atlanta, Georgia',
    year: '2010–2015',
    headline: 'Andover Trask',
    summary: [
      'Making a well-built canvas bag for myself grew into Andover Trask, an Atlanta brand of canvas and leather goods, sold direct to customers and featured in more than 25 publications.',
      'Andover Trask made handsome, functional bags from American canvas and leather, built to be carried every day rather than kept for best. I taught myself to sew from library books, designed every product and the brand around it, made the bags with a small team in our own studio, and ran the business, from purchasing and bookkeeping to wholesale and press. Ledbury, The Bitter Southerner and Appointed collaborated with us, and I talked about the business on WABE, Atlanta’s NPR station.'
    ],
    facts: [
      { label: 'Role', value: 'Founder and designer' },
      { label: 'Products', value: 'Canvas and leather goods, including totes, tool bags, aprons and zip pouches' },
      { label: 'Press', value: 'More than 25 features, 2012–2015, including The Atlanta Journal-Constitution, Southern Living, Atlanta magazine and WABE' }
    ],
    // The hub shows cardHeadline / cardType in place of headline / type (headline is the case page's h1).
    cardHeadline: 'An Atlanta brand of canvas and leather goods, sold direct to customers and featured in more than 25 publications.',
    cardType: 'Founder and designer',
    // Layered card: hub.js stacks these cutouts (back to front) on a linen ground and moves them gently.
    // left / top / width / bottom are percentages of the 3:2 card.
    card: {
      alt: 'Five Andover Trask canvas bags with leather handles: totes with grey, dark green and orange bases and an olive tool bag',
      layers: [
        { src: 'assets/images/andover-trask-card-grey.webp', left: 15.754, top: 10.243, width: 29.74, bottom: 69.671 },
        { src: 'assets/images/andover-trask-card-cream.webp', left: 33.05, top: 20.381, width: 29.601, bottom: 70.867 },
        { src: 'assets/images/andover-trask-card-olive.webp', left: 54.957, top: 36.707, width: 35.321, bottom: 82.565 },
        { src: 'assets/images/andover-trask-card-green.webp', left: 9.723, top: 36.083, width: 31.75, bottom: 82.617 },
        { src: 'assets/images/andover-trask-card-orange.webp', left: 32.912, top: 43.362, width: 32.409, bottom: 89.064 }
      ]
    },
    hero: {
      src: '../assets/images/andover-trask-hero-fallback-1600.webp',
      srcset: '../assets/images/andover-trask-hero-fallback-900.webp 900w, ../assets/images/andover-trask-hero-fallback-1600.webp 1600w, ../assets/images/andover-trask-hero-fallback-2560.webp 2560w',
      sizes: '100vw',
      alt: 'Matt Weaver stitching a canvas tote handle at an industrial sewing machine, with a finished tote behind him',
    },
    features: [
      {
        heading: 'The Standard Bag',
        variant: 'split',
        body: [
          'It started with one bag. I wanted to make bags that were handsome and functional but not pretentious, and I spent about three years on the Standard Bag before I sold one: a tote of sturdy leather and American canvas, with copper rivets. I worked by a line of Arthur Ashe’s: “Start where you are. Use what you have. Do what you can.” Part of the inspiration was my grandfather, who worked in a cobbler shop in Cedartown, Georgia.',
          'I shared my progress online, friends asked for bags of their own, and a feature in The Atlanta Journal-Constitution turned the hobby into a business. By 2015 it had become the Waxed Standard, in 20-ounce waxed canvas.'
        ],
        images: [
          {
            src: '../assets/images/andover-trask-standard-bag-960.jpg',
            alt: 'A man carrying a Standard Bag over his shoulder: natural canvas body, olive canvas base and dark brown leather handles',
          },
          {
            src: '../assets/images/andover-trask-sewing-early-421.jpg',
            alt: 'Matt Weaver smiling at a Consew industrial sewing machine, stitching a canvas strap',
          },
          {
            src: '../assets/images/andover-trask-press-ajc-960.jpg',
            alt: 'Newspaper clipping: a photograph of a canvas tote with leather handles, captioned “Matt Weaver’s sturdy waxed canvas bags are great for weekends, work or everyday errands”',
            caption: 'The Atlanta Journal-Constitution, December 2012'
          }
        ]
      },
      {
        heading: 'Building the line',
        variant: 'catalog',
        grid: true,
        body: [
          'From the Standard Bag I built a wholesale line. By 2015 it had about ten designs in more than 20 colorways, from the Huck, a smaller everyday tote, to the Harper, a take on the classic tool bag and our most popular product with florists, stylists, artists and bartenders. Many took their names from American literature; others, like the Beaufort and the Hatteras, from Southern places. Later came the Scout, in natural canvas and natural leather: of everything we made, the closest to my vision for the brand.',
          'The materials were specified as closely as the shapes: #10 cotton duck and canvas from 14 to 22 ounces, vegetable-tanned and bridle leather, solid brass rivets and double-needle stitching. The leather came from Pennsylvania, the canvas from New England, and the machinery and sewing supplies from Georgia. Every piece carried the stamp “Andover Trask / Made in Atlanta.”'
        ],
        images: [
          {
            src: '../assets/images/andover-trask-harper-line-960.jpg',
            alt: 'Harper tool tote: natural canvas lower with eight exterior pockets, olive canvas upper, zip closure and tan leather straps',
          },
          {
            src: '../assets/images/andover-trask-waxed-standard-960.jpg',
            alt: 'Waxed Standard tote in natural waxed canvas with a charcoal waxed base and natural leather straps',
          },
          {
            src: '../assets/images/andover-trask-huck-960.jpg',
            alt: 'Huck tote with a natural canvas upper, orange base and natural leather handles with washer details',
          },
          {
            src: '../assets/images/andover-trask-beaufort-960.jpg',
            alt: 'Beaufort tote in forest green canvas with leather shoulder straps and riveted tone-on-tone reinforcements',
          },
          {
            src: '../assets/images/andover-trask-faulkner-line-960.jpg',
            alt: 'Faulkner bag in natural canvas with a navy base and natural webbing handles',
          },
          {
            src: '../assets/images/andover-trask-hatteras-line-960.jpg',
            alt: 'Hatteras tote in gray and natural hand-woven cotton stripe with natural leather handles',
          },
          {
            src: '../assets/images/andover-trask-sawyer-960.jpg',
            alt: 'Sawyer tote with a gray canvas upper, natural canvas lower, front pocket and natural leather straps',
          },
          {
            src: '../assets/images/andover-trask-knox-960.jpg',
            alt: 'Knox tote in navy canvas with four exterior pockets and brown bridle leather handles',
          },
          {
            src: '../assets/images/andover-trask-apron-line-960.jpg',
            alt: 'Natural canvas apron with vegetable-tanned leather straps, brass hardware and four pockets',
          },
          {
            src: '../assets/images/andover-trask-scout-960.jpg',
            alt: 'Scout tote in natural canvas with natural leather handles, a leather tab across the opening and a small leather label',
          }
        ]
      },
      {
        heading: 'From drawing to production',
        variant: 'drawings',
        grid: true,
        body: 'I drew each design in Illustrator, with every panel, pocket and strap measured and the construction noted, then made a prototype and refined it before it went into production.',
        images: [
          {
            src: '../assets/images/andover-trask-design-wall-1536.jpg',
            alt: 'A studio wall with product sheets pinned in a row above two boards of drawings, notes and paper patterns',
            shape: 'wall'
          },
          {
            src: '../assets/images/andover-trask-workbench-1536.jpg',
            alt: 'Hand tools and a dish of brass hardware on a notebook page of measurements headed Finch, on a dark workbench',
            shape: 'bench'
          },
          {
            src: '../assets/sheets/andover-trask-drawings-2400.png',
            full: '../assets/sheets/andover-trask-drawings-4000.png',
            alt: 'Four production drawings side by side: the Finch with its three pattern pieces and measurements; the Coal Bag with a colorway table, elevations and pattern pieces; the apron outline with its pockets and leather neck strap; and a rendering of the Harper',
            caption: 'Finch, Coal Bag, apron and Harper',
            shape: 'plate'
          }
        ]
      },
      {
        heading: 'The brand',
        variant: 'brand',
        grid: true,
        body: [
          'I designed the identity myself: the monogram and wordmark, the debossed leather labels and brass branding stamp, the stationery and business cards, the website and the wholesale line sheet. I also photographed the products for the site.',
          'The brand’s line was “Carry it with you.” The copy promised goods made by hand from natural materials that wear in, each taking on its own character, with proportions drawn from storied Southern architecture. The line sheet set out each design for buyers, with its materials, dimensions and colorways.'
        ],
        images: [
          {
            src: '../assets/images/andover-trask-mark-900.png',
            alt: 'The Andover Trask monogram, an ampersand and T in a black circle, above the wordmark',
            shape: 'mark'
          },
          {
            src: '../assets/images/andover-trask-stamp-labels-1536.jpg',
            alt: 'A brass branding stamp and debossed leather labels reading Andover Trask, Made in Atlanta',
          },
          {
            src: '../assets/images/andover-trask-business-cards-1536.jpg',
            alt: 'Two stacks of business cards: black cards with the white monogram, and white cards with the Andover Trask / Made in Atlanta wordmark',
          },
          {
            src: '../assets/images/andover-trask-brand-details-1536.jpg',
            alt: 'Canvas tote with riveted leather handles beside Andover Trask stationery, a brass stamp and hand tools',
            shape: 'wide'
          },
          {
            src: '../assets/images/andover-trask-line-sheet-cover-crop-960.jpg',
            alt: 'Cover of the Andover Trask wholesale line sheet: canvas and leather totes on a stone step in front of a carved wooden door',
          },
          {
            src: '../assets/images/andover-trask-line-sheet-harper-960.jpg',
            alt: 'Line sheet page for the Harper tool tote, with a product photograph, description and specifications',
            shape: 'print'
          }
        ]
      },
      {
        heading: 'In the studio',
        variant: 'studio',
        grid: true,
        body: 'We made everything in our own studio in Atlanta. I ran it with one full-time employee and part-time help, and handled the purchasing, bookkeeping and production alongside the design.',
        images: [
          {
            src: '../assets/images/andover-trask-studio-1536.jpg',
            alt: 'Matt Weaver at a sewing machine in the Andover Trask studio',
            shape: 'wide'
          },
          {
            src: '../assets/images/andover-trask-cutting-1536.jpg',
            alt: 'Matt Weaver folding canvas at a cutting table, with finished bags hanging on the wall behind him',
            shape: 'tall'
          },
          {
            src: '../assets/images/andover-trask-handle-punch-1536.jpg',
            alt: 'Hands using a rotary punch on a leather handle beside a canvas tote',
            shape: 'tall'
          },
          {
            src: '../assets/images/andover-trask-label-sewing-1200.jpg',
            alt: 'An industrial sewing machine needle stitching a small monogram label onto natural canvas',
          },
          {
            src: '../assets/images/andover-trask-boxed-orders-1200.jpg',
            alt: 'Striped canvas totes with leather handles and hang tags packed in shipping boxes',
          }
        ]
      },
      {
        heading: 'In the wild',
        variant: 'wild',
        grid: true,
        body: [
          'Andover Trask grew up alongside Instagram, which was still new when I started the brand. Photographs of the bags out in the world, carried, packed and put to work, did much of the work of introducing it, and partnerships with other businesses carried it further.',
          'West Elm also chose Andover Trask for West Elm Local, its program of goods from local makers, at its Avalon store in Alpharetta, which opened in 2014, and at its Ponce City Market store in Atlanta in 2015.'
        ],
        images: [
          {
            src: '../assets/images/andover-trask-scout-carried-1536.jpg',
            alt: 'A woman in a white top carrying a natural canvas Scout tote over her shoulder on a tree-lined path',
          },
          {
            src: '../assets/images/andover-trask-wild-porch-1000.jpg',
            alt: 'Andover Trask totes and a Harper tool bag on a wooden table on a porch, among potted plants',
          },
          {
            src: '../assets/images/andover-trask-wild-beach-1000.jpg',
            alt: 'A brown canvas tote with leather handles on a beach beside white sneakers, with aviator sunglasses hooked on its pocket',
          },
          {
            src: '../assets/images/andover-trask-wild-alley-1000.webp',
            alt: 'A man in a white polo shirt holding up a navy and natural canvas tote in a lane between brick buildings',
          },
          {
            src: '../assets/images/andover-trask-wild-brick-1000.jpg',
            alt: 'A navy canvas tote with brown leather handles on a brick ledge in front of a brick wall',
          },
          {
            src: '../assets/images/andover-trask-wild-grey-1000.jpg',
            alt: 'A man in a chambray shirt carrying a grey and natural canvas tote with leather handles',
          },
          {
            src: '../assets/images/andover-trask-scout-table-1536.jpg',
            alt: 'A natural canvas tote with leather handles lying on a wooden table with sunglasses, a scarf and a glass of whiskey',
          },
          {
            src: '../assets/images/andover-trask-wild-sidewalk-480.jpg',
            alt: 'A navy and orange canvas tote with leather straps carried on the shoulder along a sidewalk',
          },
          {
            src: '../assets/images/andover-trask-wild-camo-1000.jpg',
            alt: 'A woman carrying a natural canvas tote with a camouflage base and leather handles',
          }
        ]
      },
      {
        heading: 'Collaborations',
        variant: 'collab',
        grid: true,
        body: [
          'I also made products with other brands. For The Bitter Southerner, I made a small batch of co-branded totes in late 2014, finished with a leather logo label and a hang tag; one run was in 24-ounce black canvas with black webbing handles. For Appointed, I designed a pair of zip pouches in 2015: a large 11-by-7-inch pouch with a zippered front pocket and a small 8-by-3-inch pouch, both lined in nylon and finished with a co-branded leather label.',
          'In 2015 we also collaborated with Ledbury, the Richmond shirtmaker.'
        ],
        images: [
          {
            src: '../assets/images/andover-trask-bitter-southerner-totes-1128.jpg',
            alt: 'A row of black canvas totes with black webbing handles, each with an Andover Trask × The Bitter Southerner hang tag',
            label: 'The Bitter Southerner',
            caption: '2014'
          },
          {
            src: '../assets/images/andover-trask-bitter-southerner-tote-960.jpg',
            alt: 'Natural canvas tote with a dark base, canvas handles, a leather label and a hang tag reading Andover Trask × The Bitter Southerner',
            shape: 'cut'
          },
          {
            src: '../assets/images/andover-trask-bitter-southerner-badge-800.jpg',
            alt: 'A vegetable-tanned leather badge debossed Andover Trask × The Bitter Southerner, Made in Atlanta, stitched to black canvas',
          },
          {
            src: '../assets/images/andover-trask-appointed-pouches-1536.jpg',
            alt: 'A man in a chambray shirt holding a stack of navy and natural canvas zip pouches against a corrugated metal wall',
            label: 'Appointed',
            caption: '2015'
          },
          {
            src: '../assets/images/andover-trask-appointed-pouch-cutout-960.jpg',
            alt: 'Navy waxed canvas pouch with two zippers, a leather zipper pull and a leather label reading Andover Trask × Appointed',
            shape: 'cut'
          },
          {
            src: '../assets/images/andover-trask-appointed-drawing-1400.png',
            alt: 'Drawing of two zip pouches with measurements: a large 11 by 7 inch top-zip pouch with a zippered front pocket, and a small 8 by 3 inch top-zip pouch, both with nylon lining',
            shape: 'print'
          }
        ]
      },
      {
        heading: 'Press and community',
        variant: 'reach',
        grid: true,
        body: [
          'Through A Book for Every Bag, each bag bought on our website paid for a new book for a child or young adult with little access to books: a fitting return for a business that began with library books.',
          'Between 2012 and 2015 the brand appeared in more than 25 publications, from The Atlanta Journal-Constitution and Southern Living’s Hot List to Atlanta magazine, Eide Magazine, UrbanDaddy and Jezebel, and I talked about the business on WABE’s City Lights.'
        ],
        quote: { text: 'Take everything to go with the all-American totes of Andover Trask.', cite: 'Atlanta Homes & Lifestyles, 2013' },
        images: [
          {
            src: '../assets/images/andover-trask-press-atlanta-page-1200.jpg',
            alt: 'Atlanta magazine Arbiter section opener headlined Totes McGoats: a striped Andover Trask Hatteras tote with two baby goats climbing out of it, on a sky-blue background',
            caption: 'Atlanta magazine, April 2014',
            shape: 'feature'
          },
          {
            src: '../assets/images/andover-trask-press-ahl-sq-960.jpg',
            alt: 'Atlanta Homes & Lifestyles style news page with a natural canvas tote under the heading Summertime Essential',
            caption: 'Atlanta Homes & Lifestyles, 2013 (product photograph updated to the Scout)',
            shape: 'print'
          },
          {
            src: '../assets/images/andover-trask-press-eide-sq-960.jpg',
            alt: 'Eide Magazine page titled Travel Like a Southerner, featuring a striped Hatteras tote',
            caption: 'Eide Magazine, Summer 2015',
            shape: 'print'
          },
          {
            src: '../assets/images/andover-trask-press-spread-sq-960.jpg',
            alt: 'An open magazine with the Harper tool tote on the left-hand page',
            shape: 'print'
          }
        ]
      }
    ],
    outcomeHeading: 'What I learned',
    outcome: [
      'I sold Andover Trask in 2015. Building it from a hobby was the broadest education I have had in making things and bringing them to market.',
      'It took craft: sewing, patterning and leatherwork, learned by hand. It took product design: drawing each bag for production and refining it through prototypes. It took brand building, from the identity to the photography and website, and business management: purchasing, bookkeeping, managing a team and selling wholesale to a national retailer. The results came in the same range, from West Elm Local and collaborations with Ledbury, The Bitter Southerner and Appointed to an interview on Atlanta’s NPR station and more than 25 features in three years.',
      'Studio and brand photographs by Sawyer Baird; Appointed pouches by Sterling Graves.'
    ]
  },
  {
    slug: 'memoire-du-sol',
    title: 'Mémoire du Sol',
    location: 'Fabric collection concept',
    year: '2026',
    type: 'Textile design',
    headline: 'A collection of printed linen fabrics for interior designer Robert Brown.',
    summary: [
      'For Atlanta interior designer Robert Brown, I developed a fabric collection that draws on his existing work and inspiration. I designed the patterns, then built an AI workflow that renders the fabrics into Robert Brown’s own interiors while keeping each true to its source. The exercise showed how digital printing and pre-production generative renderings can deliver boutique, artisan-quality fabrics without the waste or overhead of iterative physical sampling.'
    ],
    facts: [
      { label: 'Role', value: 'Concept, patterns, renderings and site' },
      { label: 'Process', value: 'Hand drawing and drafting, with AI for mock-ups and renderings' },
      { label: 'Application', value: 'Interior upholstery and drapery fabrics' }
    ],
    card: {
      src: 'assets/images/memoire-du-sol-room-900.webp',
      srcset: 'assets/images/memoire-du-sol-room-900.webp 900w, assets/images/memoire-du-sol-room-1536.webp 1536w',
      fabrics: [1, 2, 4, 3, 5].map(i => `assets/images/memoire-du-sol-drape-${i}.webp`),
      alt: 'Sitting room with full-height patterned linen drapes'
    },
    hero: {
      src: '../assets/images/memoire-du-sol-hero-1600.webp',
      srcset: '../assets/images/memoire-du-sol-hero-900.webp 900w, ../assets/images/memoire-du-sol-hero-1600.webp 1600w, ../assets/images/memoire-du-sol-hero-2400.webp 2400w',
      alt: 'Rendering of a sitting room with full-height curtains in the Carved in Stone pattern, a pale sofa and a rust velvet chair'
    },
    features: [
      {
        heading: 'Patterns',
        variant: 'patterns',
        grid: true,
        images: [
          { src: '../assets/images/memoire-du-sol-deep-water.webp', alt: 'Rows of jagged indigo marks forming loose diamonds on natural linen', caption: 'Deep Water' },
          { src: '../assets/images/memoire-du-sol-palmyra.webp', alt: 'Overlapping rounded charcoal and cinnabar shapes on natural linen', caption: 'Palmyra' },
          { src: '../assets/images/memoire-du-sol-fall-of-rome.webp', alt: 'Charcoal temples, urns, lyres, figures and olive branches scattered on natural linen', caption: 'Fall of Rome' },
          { src: '../assets/images/memoire-du-sol-amphora.webp', alt: 'Large black rounded and vessel-like shapes on natural linen', caption: 'Amphora' },
          { src: '../assets/images/memoire-du-sol-aventine.webp', alt: 'Ochre leaves and dusty pink flowers on pale linen', caption: 'Aventine' },
          { src: '../assets/images/memoire-du-sol-hieroglyph.webp', alt: 'Dense irregular black rectangles stepping across natural linen', caption: 'Hieroglyph' },
          { src: '../assets/images/memoire-du-sol-undertow.webp', alt: 'Ink blue horizontal waves interrupted by rounded drops on natural linen', caption: 'Undertow' },
          { src: '../assets/images/memoire-du-sol-catacomb.webp', alt: 'Heavy black maze-like lines with rounded turns on natural linen', caption: 'Catacomb' },
          { src: '../assets/images/memoire-du-sol-carved-in-stone.webp', alt: 'Interlocking angular taupe forms on natural linen', caption: 'Carved in Stone' },
          { src: '../assets/images/memoire-du-sol-aeterna.webp', alt: 'Black branching coral-like forms on softly folded natural linen', caption: 'Aeterna' }
        ]
      },
      {
        heading: 'In the room',
        variant: 'rooms',
        grid: true,
        images: [
          { src: '../assets/images/memoire-du-sol-room-amphora.webp', alt: 'Rendering of a living room with a pair of chairs upholstered in the large black Amphora pattern, beside a fireplace', caption: 'Amphora', shape: 'wide' },
          { src: '../assets/images/memoire-du-sol-room-fall-of-rome.webp', alt: 'Rendering of a skirted chair upholstered in the Fall of Rome pattern', caption: 'Fall of Rome' },
          { src: '../assets/images/memoire-du-sol-room-undertow.webp', alt: 'Rendering of a dark-framed armchair upholstered in the Undertow pattern, in a charcoal study', caption: 'Undertow' },
          { src: '../assets/images/memoire-du-sol-room-catacomb.webp', alt: 'Rendering of full-height curtains in the Catacomb pattern beside a steel window', caption: 'Catacomb' },
          { src: '../assets/images/memoire-du-sol-room-deep-water.webp', alt: 'Rendering of a sitting room with curtains and a round ottoman in the Deep Water pattern', caption: 'Deep Water' },
          { src: '../assets/images/memoire-du-sol-room-aeterna.webp', alt: 'Rendering of a full-height curtain in the Aeterna pattern behind a sculpture and a low table', caption: 'Aeterna' },
          { src: '../assets/images/memoire-du-sol-room-hadrians-wall.webp', alt: 'Rendering of a wing chair upholstered in large brown and rust blocks, in a paneled room', caption: 'Hadrian’s Wall' }
        ]
      }
    ],
    link: { href: 'https://rb.weaver-yuwono.com/', label: 'Full collection' }
  },
  {
    slug: 'quick-text',
    title: 'Quick Text',
    location: 'Mac app',
    year: '2026',
    type: 'Personal tool',
    headline: 'A Mac app that turns a few keystrokes into complete instructions.',
    summary: [
      'Working with AI tools means giving the same instructions again and again: ask questions first, label the choices, skip the small talk. I kept retyping them, or hunting for them, as I moved from one tool to another.',
      'In July 2026 I started Quick Text to put a stop to that. It keeps each instruction as a phrase that I can copy from a library or call up with a short code in any app. It has since learned to handle phrases with blanks to fill in, and to take dictation.'
    ],
    facts: [
      { label: 'Role', value: 'Designer, directing AI coding agents' },
      { label: 'Built with', value: 'Swift and SwiftUI, for the Mac' },
      { label: 'Reach', value: 'Codes also work on iPhone and iPad' },
      { label: 'Status', value: 'In use since July 2026; not distributed' }
    ],
    card: {
      typing: true,
      src: 'assets/images/quick-text-type.webp',
      alt: 'The short code xint typed in a message, with its full instruction offered as the suggestion, beside the Quick Text phrase library'
    },
    // quick-text.js adds each section's figure (see DEMOS there), keyed by `variant`.
    features: [
      {
        heading: 'Assembling a prompt',
        variant: 'qt-assemble',
        body: 'Each phrase does one job, and each has a short code. Typed one after another, the codes expand in place, so a request of a few words picks up its working rules in a single line. When I would rather browse or search, a keyboard shortcut opens the library from any app.'
      },
      {
        heading: 'Beyond the app',
        variant: 'qt-sync',
        body: [
          'The codes use the text replacement feature already built into macOS. Quick Text writes its phrases there, and iCloud carries them to my iPhone and iPad, where the same code expands without another app to install. Before it writes anything, Quick Text lists every change. It touches only the codes it created and leaves my other replacements alone.',
          'One part took some detective work. On macOS 27, the system call that saves a replacement reports success but no longer switches it on. Quick Text therefore writes to both places where the Mac keeps replacements, then checks that they agree.'
        ]
      },
      {
        heading: 'Variables',
        variant: 'qt-variables',
        body: 'Some instructions change a little each time. A phrase can hold a blank to type in, a choice to pick, or a shared variable: a short name that stands in for a longer description. The card stays readable, while the copied text carries the full wording. When I edit a shared variable, the app asks whether to update every phrase that uses it or to start a separate copy.'
      },
      {
        heading: 'Dictation',
        variant: 'qt-dictate',
        body: [
          'Holding the right Option key turns speech into text at the cursor, in any app; releasing it finishes. The words appear in a small panel as I speak, and early guesses are corrected as more of the sentence arrives. A personal dictionary helps with unusual names.',
          'Speech is rarely ready to use as it comes, so an optional cleanup step follows, with a phrase from the same library as its prompt. One phrase turns a rambling thought into instructions for an AI agent. Others produce an email, a text message or simply a clean transcript.',
          'It also costs very little. The audio goes to Google’s Gemini API, which charges only for the minutes used, at about $0.009 each. Wispr Flow is a finished commercial product, with notetaking and team features that mine does not have. For dictation alone, however, October cost me less than a tenth of its $15 monthly price.'
        ]
      }
    ],
    outcomeHeading: 'Reflection',
    outcome: 'I designed the app and directed AI coding agents to build it in Swift, with automated tests for the sync, variable and dictation code. Several of its rules concern what the app refuses to do. A phrase with an unfilled blank cannot be synced, because the system has no way to ask for the missing word. A shared variable never changes other phrases without asking. A recording without speech is discarded, because the transcription model once turned about a second of silence into a twelve-word sentence.'
  },
  {
    slug: 'bullfinch',
    title: 'Bullfinch',
    location: '[Where it runs]',
    year: '[Year]',
    type: 'Personal system',
    headline: 'A personal intelligence system that connects what I keep, read and build.',
    summary: [
      'Bullfinch works across my email, files, messages and software projects. It keeps context over time and raises what deserves attention before I ask. Three 40-second recordings show it at work.'
    ],
    facts: [
      { label: 'Role', value: '[Role]' },
      { label: 'Built with', value: '[Tools and models]' },
      { label: 'Reach', value: '[Apps and devices it works across]' },
      { label: 'Status', value: '[In use since …]' }
    ],
    card: {
      src: 'assets/images/bullfinch-card-900.webp',
      srcset: 'assets/images/bullfinch-card-900.webp 900w, assets/images/bullfinch-card-1536.webp 1536w',
      alt: 'A Bullfinch notification over an inbox: an invoice may repeat a charge already paid'
    },
    // bullfinch.js adds each section's recording (see DEMOS there), keyed by `variant`.
    features: [
      {
        heading: 'Anticipating consequences',
        variant: 'bf-consequences',
        body: 'A contractor’s invoice for our condominium’s insurance claim repeats a charge that was already paid. Bullfinch finds the match and traces what paying it again would mean for the reserve fund, the claim and the trustees.'
      },
      {
        heading: 'Lifelong learning',
        variant: 'bf-learning',
        body: 'Bullfinch draws on places I have been, my oil painting, art history, design and the wines I like, and builds lessons from where they overlap.'
      },
      {
        heading: 'Compounding productivity',
        variant: 'bf-productivity',
        body: 'Across my software projects, Bullfinch spots chances to share infrastructure, carry design preferences from one project to the next and use AI models more efficiently.'
      }
    ],
    outcomeHeading: 'Reflection',
    outcome: '[Reflection, written from the Bullfinch fact record: how it was designed and built, and what it refuses to do.]'
  }
];
