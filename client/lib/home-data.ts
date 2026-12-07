/** Presentation fixtures only; these are not catalog IDs, fares or availability. */
export const stations = ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna", "Cox’s Bazar", "Rangpur"] as const;

export const popularRoutes = [
  {
    from: "Dhaka", to: "Chattogram", description: "City streets to coastal horizons", train: "Subarna Express",
    image: "/images/chattogram-lake.jpg", imageAlt: "Chattogram buildings beside a lake under a blue sky",
  },
  {
    from: "Dhaka", to: "Sylhet", description: "A journey toward the tea gardens", train: "Parabat Express",
    image: "/images/sylhet-tea-garden.jpg", imageAlt: "Green tea bushes and shade trees at Lakkatura in Sylhet",
  },
  {
    from: "Dhaka", to: "Rajshahi", description: "Discover the city beside the Padma", train: "Silkcity Express",
    image: "/images/rajshahi-river.jpg", imageAlt: "A passenger boat on the river beside the Rajshahi waterfront",
  },
  {
    from: "Chattogram", to: "Sylhet", description: "From the port city to green hills", train: "Udayan Express",
    image: "/images/sylhet-tea-garden.jpg", imageAlt: "Green tea bushes and shade trees at Lakkatura in Sylhet",
  },
  {
    from: "Sylhet", to: "Chattogram", description: "Leave the tea gardens for a coastal escape", train: "Paharika Express",
    image: "/images/chattogram-lake.jpg", imageAlt: "Chattogram buildings beside a lake under a blue sky",
  },
  {
    from: "Khulna", to: "Rajshahi", description: "Explore western Bangladesh by rail", train: "Sagardari Express",
    image: "/images/rajshahi-river.jpg", imageAlt: "A passenger boat on the river beside the Rajshahi waterfront",
  },
] as const;
