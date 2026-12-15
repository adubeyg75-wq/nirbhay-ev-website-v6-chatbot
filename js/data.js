/* Nirbhay EV - single source of truth for showroom, lineup and prices.
   Mirrors data/site.json and data/models.json (build/mkdata.py writes all three).
   Prices: owner's printed price list (lithium) and whiteboard list (lead-acid), Dec 2026. */
window.NIRBHAY_DATA = {
  "brand": {
    "name": "Nirbhay EV",
    "tagline": "Ride Fearless, Ride Electric",
    "tagline2": "A Greener Tomorrow Together",
    "ownerName": ""
  },
  "showroom": {
    "name": "Nirbhay EV",
    "address": "Shop No. 09, New Shrushti CHS, Gaganvihar Complex, Achole Road, Nalasopara East, Maharashtra 401209",
    "mapQuery": "Nirbhay EV, Achole Road, Nalasopara East",
    "phone": "+91 77678 88898",
    "tel": "tel:+917767888898",
    "whatsapp": "https://wa.me/917767888898",
    "email": "nirbhayev2026@gmail.com",
    "googleRating": 5.0,
    "googleReviewCount": 2,
    "reviews": [
      {
        "text": "Good service and good people are there",
        "date": "11 July 2026",
        "source": "Google",
        "authorName": "Google reviewer"
      },
      {
        "text": "Best scooter ever seen",
        "date": "21 June 2026",
        "source": "Google",
        "authorName": "Google reviewer"
      }
    ],
    "hours": {
      "open": "10:00",
      "close": "21:00",
      "timezone": "Asia/Kolkata",
      "note": "Open every day"
    },
    "landmarks": [
      "Capital Mall",
      "D-Mart",
      "Neminath Hospital",
      "About 1 km from Nalasopara station"
    ],
    "mapsUrl": "https://www.google.com/maps/search/?api=1&query=Nirbhay%20EV%2C%20Achole%20Road%2C%20Nalasopara%20East",
    "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=Nirbhay%20EV%2C%20Achole%20Road%2C%20Nalasopara%20East",
    "mapEmbed": "https://maps.google.com/maps?q=Nirbhay%20EV%2C%20Achole%20Road%2C%20Nalasopara%20East&z=16&output=embed"
  },
  "pricing": {
    "asOf": "Dec 2026",
    "note": "Prices as per showroom list, Dec 2026; confirm on WhatsApp.",
    "lithium": {
      "label": "Lithium phosphate (LFP)",
      "warrantyYears": 6,
      "warranty": "Battery warranty 3+3 = 6 years",
      "features": [
        "Fire-proof smart lithium phosphate (LFP) battery",
        "IP64 rating",
        "Battery warranty 3+3 = 6 years"
      ]
    },
    "leadAcid": {
      "label": "Lead-acid",
      "warrantyYears": 1,
      "warranty": "1 year warranty"
    },
    "rangeNote": "Ranges shown are practical figures for Mumbai and other metros. In non-metro cities all models can give up to 15 km more. Actual range also depends on riding style and load."
  },
  "operator": {
    "status": "coming-soon",
    "title": "Operator model (Rent)",
    "note": "Coming soon. Message us on WhatsApp and we will tell you when it starts."
  },
  "models": [
    {
      "id": "plus",
      "name": "Plus",
      "tagline": "Smart Choice for Everyday Ride",
      "kind": "scooter",
      "kindLabel": "Scooter",
      "art": "assets/img/scooter.svg",
      "popular": false,
      "lithium": [
        {
          "battery": "51V × 24Ah",
          "volts": 51,
          "ah": 24,
          "peakW": 850,
          "rangeKm": "50-60",
          "price": 60999
        },
        {
          "battery": "51V × 30Ah",
          "volts": 51,
          "ah": 30,
          "peakW": 850,
          "rangeKm": "60-70",
          "price": 67999
        },
        {
          "battery": "51V × 36Ah",
          "volts": 51,
          "ah": 36,
          "peakW": 850,
          "rangeKm": "75-90",
          "price": 72999
        }
      ],
      "leadAcid": [
        {
          "rangeKm": "60",
          "price": 48000
        },
        {
          "rangeKm": "80",
          "price": 58000
        },
        {
          "rangeKm": "90-100",
          "price": 63000
        }
      ]
    },
    {
      "id": "earg",
      "name": "Earg",
      "tagline": "More Power More Range",
      "kind": "scooter",
      "kindLabel": "Scooter",
      "art": "assets/img/scooter.svg",
      "popular": false,
      "lithium": [
        {
          "battery": "51V × 24Ah",
          "volts": 51,
          "ah": 24,
          "peakW": 1000,
          "rangeKm": "50-60",
          "price": 67999
        },
        {
          "battery": "51V × 30Ah",
          "volts": 51,
          "ah": 30,
          "peakW": 1000,
          "rangeKm": "65-75",
          "price": 77999
        },
        {
          "battery": "51V × 36Ah",
          "volts": 51,
          "ah": 36,
          "peakW": 1000,
          "rangeKm": "75-90",
          "price": 81999
        }
      ],
      "leadAcid": [
        {
          "rangeKm": "60",
          "price": 56000
        },
        {
          "rangeKm": "80",
          "price": 66000
        },
        {
          "rangeKm": "90-100",
          "price": 73000
        }
      ]
    },
    {
      "id": "e4",
      "name": "E4",
      "tagline": "Style Meets Performance",
      "kind": "scooter",
      "kindLabel": "Scooter",
      "art": "assets/img/scooter.svg",
      "popular": false,
      "lithium": [
        {
          "battery": "64V × 24Ah",
          "volts": 64,
          "ah": 24,
          "peakW": 1200,
          "rangeKm": "55-65",
          "price": 80999
        },
        {
          "battery": "64V × 30Ah",
          "volts": 64,
          "ah": 30,
          "peakW": 1200,
          "rangeKm": "70-80",
          "price": 91999
        },
        {
          "battery": "64V × 40Ah",
          "volts": 64,
          "ah": 40,
          "peakW": 1200,
          "rangeKm": "90-100",
          "price": 105999
        }
      ],
      "leadAcid": [
        {
          "rangeKm": "60",
          "price": 68000
        },
        {
          "rangeKm": "80",
          "price": 75000
        },
        {
          "rangeKm": "100-110",
          "price": 85000
        }
      ]
    },
    {
      "id": "alpha",
      "name": "Alpha",
      "tagline": "Powerful & Premium",
      "kind": "scooter",
      "kindLabel": "Scooter",
      "art": "assets/img/scooter.svg",
      "popular": false,
      "lithium": [
        {
          "battery": "64V × 24Ah",
          "volts": 64,
          "ah": 24,
          "peakW": 1200,
          "rangeKm": "55-65",
          "price": 86999
        },
        {
          "battery": "64V × 30Ah",
          "volts": 64,
          "ah": 30,
          "peakW": 1200,
          "rangeKm": "70-80",
          "price": 97999
        },
        {
          "battery": "64V × 42Ah",
          "volts": 64,
          "ah": 42,
          "peakW": 1200,
          "rangeKm": "90-100",
          "price": 112999
        }
      ],
      "leadAcid": [
        {
          "rangeKm": "60",
          "price": 77000
        },
        {
          "rangeKm": "80",
          "price": 83000
        },
        {
          "rangeKm": "100-110",
          "price": 92000
        }
      ]
    },
    {
      "id": "storm",
      "name": "Storm",
      "tagline": "Built for Longer Journeys",
      "kind": "scooter",
      "kindLabel": "Scooter",
      "art": "assets/img/scooter.svg",
      "popular": false,
      "lithium": [
        {
          "battery": "64V × 30Ah",
          "volts": 64,
          "ah": 30,
          "peakW": 1500,
          "rangeKm": "60",
          "price": 117000
        },
        {
          "battery": "64V × 40Ah",
          "volts": 64,
          "ah": 40,
          "peakW": 1500,
          "rangeKm": "80-90",
          "price": 132000
        },
        {
          "battery": "64V × 60Ah",
          "volts": 64,
          "ah": 60,
          "peakW": 1500,
          "rangeKm": "120-130",
          "price": 151999
        }
      ],
      "leadAcid": [
        {
          "rangeKm": "50-60",
          "price": 98000
        },
        {
          "rangeKm": "90-100",
          "price": 110000
        },
        {
          "rangeKm": "120+",
          "price": null
        }
      ]
    },
    {
      "id": "loader-2w",
      "name": "2W Loader",
      "tagline": "Heavy Load Easy Drive",
      "kind": "loader2w",
      "kindLabel": "Cargo 2-wheeler",
      "art": "assets/img/loader-2w.svg",
      "popular": false,
      "lithium": [
        {
          "battery": "64V × 30Ah",
          "volts": 64,
          "ah": 30,
          "peakW": 1200,
          "rangeKm": "55-70",
          "price": 96999
        },
        {
          "battery": "64V × 45Ah",
          "volts": 64,
          "ah": 45,
          "peakW": 1200,
          "rangeKm": "85-100",
          "price": 114999
        },
        {
          "battery": "64V × 60Ah",
          "volts": 64,
          "ah": 60,
          "peakW": 1200,
          "rangeKm": "110-125",
          "price": 137999
        }
      ],
      "leadAcid": [
        {
          "rangeKm": "60",
          "price": 80000
        },
        {
          "rangeKm": "80",
          "price": 88000
        }
      ]
    },
    {
      "id": "loader-3w",
      "name": "3W Loader",
      "tagline": "More Capacity More Possibilities",
      "kind": "loader3w",
      "kindLabel": "Cargo 3-wheeler",
      "art": "assets/img/loader-3w.svg",
      "popular": false,
      "lithium": [
        {
          "battery": "64V × 30Ah",
          "volts": 64,
          "ah": 30,
          "peakW": 1500,
          "rangeKm": "45-60",
          "price": 126999
        },
        {
          "battery": "64V × 45Ah",
          "volts": 64,
          "ah": 45,
          "peakW": 1500,
          "rangeKm": "70-85",
          "price": 144999
        },
        {
          "battery": "64V × 60Ah",
          "volts": 64,
          "ah": 60,
          "peakW": 1500,
          "rangeKm": "90-120",
          "price": 167999
        }
      ],
      "leadAcid": [
        {
          "rangeKm": "45",
          "price": 99000
        },
        {
          "rangeKm": "60",
          "price": 109000
        }
      ]
    },
    {
      "id": "activa-3w",
      "name": "3W Activa",
      "tagline": "Comfortable Ride for Every Load",
      "kind": "activa3w",
      "kindLabel": "3-wheeler",
      "art": "assets/img/activa-3w.svg",
      "popular": false,
      "lithium": [
        {
          "battery": "64V × 30Ah",
          "volts": 64,
          "ah": 30,
          "peakW": 1500,
          "rangeKm": "45-60",
          "price": 101999
        },
        {
          "battery": "64V × 45Ah",
          "volts": 64,
          "ah": 45,
          "peakW": 1500,
          "rangeKm": "70-85",
          "price": 120399
        },
        {
          "battery": "64V × 60Ah",
          "volts": 64,
          "ah": 60,
          "peakW": 1500,
          "rangeKm": "90-120",
          "price": 142999
        }
      ],
      "leadAcid": []
    }
  ],
  "calculator": {
    "defaults": {
      "petrolPricePerLitre": 104,
      "petrolScooterMileageKmpl": 45,
      "electricityRatePerUnit": 9,
      "evUnitsPerFullCharge": 1.8,
      "evRangeKm": 55
    }
  },
  "tour": {
    "whatsappNumber": "https://wa.me/917767888898",
    "slotsStart": "10:00",
    "slotsEnd": "21:00",
    "lastSlot": "20:00",
    "timezone": "Asia/Kolkata"
  }
};
