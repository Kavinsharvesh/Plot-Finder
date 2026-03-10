const dotenv = require("dotenv");
const connectDB = require("./config/db");
const User = require("./models/User");
const Listing = require("./models/Listing");

dotenv.config({ path: "./.env" });

const tamilNaduDistricts = [
  "Ariyalur",
  "Chengalpattu",
  "Chennai",
  "Coimbatore",
  "Cuddalore",
  "Dharmapuri",
  "Dindigul",
  "Erode",
  "Kallakurichi",
  "Kanchipuram",
  "Kanniyakumari",
  "Karur",
  "Krishnagiri",
  "Madurai",
  "Mayiladuthurai",
  "Nagapattinam",
  "Namakkal",
  "Nilgiris",
  "Perambalur",
  "Pudukkottai",
  "Ramanathapuram",
  "Ranipet",
  "Salem",
  "Sivagangai",
  "Tenkasi",
  "Thanjavur",
  "Theni",
  "Thoothukudi",
  "Tiruchirappalli",
  "Tirunelveli",
  "Tirupathur",
  "Tiruppur",
  "Tiruvallur",
  "Tiruvannamalai",
  "Tiruvarur",
  "Vellore",
  "Viluppuram",
  "Virudhunagar",
];

const districtCenters = {
  Ariyalur: [79.0756, 11.1398],
  Chengalpattu: [79.9812, 12.6819],
  Chennai: [80.2707, 13.0827],
  Coimbatore: [76.9558, 11.0168],
  Cuddalore: [79.7583, 11.7447],
  Dharmapuri: [78.157, 12.1277],
  Dindigul: [77.9803, 10.3673],
  Erode: [77.7172, 11.341],
  Kallakurichi: [78.9647, 11.738],
  Kanchipuram: [79.7036, 12.8342],
  Kanniyakumari: [77.5385, 8.0883],
  Karur: [78.0824, 10.9601],
  Krishnagiri: [78.2207, 12.5186],
  Madurai: [78.1198, 9.9252],
  Mayiladuthurai: [79.655, 11.1035],
  Nagapattinam: [79.8449, 10.7656],
  Namakkal: [78.1674, 11.2194],
  Nilgiris: [76.695, 11.4916],
  Perambalur: [78.8781, 11.2333],
  Pudukkottai: [78.8214, 10.3797],
  Ramanathapuram: [78.8567, 9.3639],
  Ranipet: [79.3333, 12.9333],
  Salem: [78.146, 11.6643],
  Sivagangai: [78.4809, 9.847],
  Tenkasi: [77.3152, 8.959],
  Thanjavur: [79.1378, 10.7867],
  Theni: [77.4768, 10.0104],
  Thoothukudi: [78.1348, 8.7642],
  Tiruchirappalli: [78.6932, 10.7905],
  Tirunelveli: [77.7052, 8.7139],
  Tirupathur: [78.5686, 12.495],
  Tiruppur: [77.3411, 11.1085],
  Tiruvallur: [79.9089, 13.1439],
  Tiruvannamalai: [79.0747, 12.2253],
  Tiruvarur: [79.636, 10.7722],
  Vellore: [79.1333, 12.9165],
  Viluppuram: [79.4861, 11.9401],
  Virudhunagar: [77.9579, 9.586],
};

const sellers = [
  { name: "Arun Kumar", email: "seller1@plotsfinder.in", phone: "9000000001", password: "Plot@1234" },
  { name: "Priya N", email: "seller2@plotsfinder.in", phone: "9000000002", password: "Plot@1234" },
  { name: "Vignesh R", email: "seller3@plotsfinder.in", phone: "9000000003", password: "Plot@1234" },
  { name: "Meena S", email: "seller4@plotsfinder.in", phone: "9000000004", password: "Plot@1234" },
  { name: "Karthik P", email: "seller5@plotsfinder.in", phone: "9000000005", password: "Plot@1234" },
  { name: "Deepa M", email: "seller6@plotsfinder.in", phone: "9000000006", password: "Plot@1234" },
  { name: "Raja T", email: "seller7@plotsfinder.in", phone: "9000000007", password: "Plot@1234" },
  { name: "Anitha V", email: "seller8@plotsfinder.in", phone: "9000000008", password: "Plot@1234" },
  { name: "Suresh B", email: "seller9@plotsfinder.in", phone: "9000000009", password: "Plot@1234" },
  { name: "Harini L", email: "seller10@plotsfinder.in", phone: "9000000010", password: "Plot@1234" },
  { name: "Balaji D", email: "seller11@plotsfinder.in", phone: "9000000011", password: "Plot@1234" },
  { name: "Nisha K", email: "seller12@plotsfinder.in", phone: "9000000012", password: "Plot@1234" },
];

const plotTypes = ["residential", "commercial", "agricultural"];
const possession = ["ready_to_register", "ready_to_construct", "under_development"];

const buildListings = (usersByEmail) => {
  const docs = [];
  let index = 0;

  tamilNaduDistricts.forEach((district) => {
    const [baseLng, baseLat] = districtCenters[district] || [78.6569, 11.1271];
    for (let i = 1; i <= 3; i += 1) {
      const seller = sellers[index % sellers.length];
      const user = usersByEmail.get(seller.email);
      const sizeSqft = 1200 + i * 300 + (index % 5) * 100;
      const cent = Number((sizeSqft / 435.6).toFixed(2));
      const priceLakhs = 18 + i * 4 + (index % 7) * 1.5;
      const lat = Number((baseLat + i * 0.005 + (index % 3) * 0.001).toFixed(6));
      const lng = Number((baseLng + i * 0.005 + (index % 4) * 0.001).toFixed(6));

      docs.push({
        title: `PF Seed ${district} Plot ${i}`,
        location: `${district} Main Road, Sector ${i}`,
        locality: `${district} Town`,
        district,
        latitude: lat,
        longitude: lng,
        imageUrl: `https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&h=800&fit=crop&auto=format&q=80&sig=${index + 1}`,
        plotType: plotTypes[(i - 1) % plotTypes.length],
        size: `${sizeSqft} sqft (${cent} cent)`,
        sizeSqft,
        sizeCent: cent,
        price: `Rs ${priceLakhs.toFixed(1)} Lakhs`,
        priceLakhs: Number(priceLakhs.toFixed(1)),
        isNegotiable: i % 2 === 0,
        facing: i % 2 === 0 ? "East Facing" : "North Facing",
        approvalType: i % 2 === 0 ? "DTCP Approved" : "CMDA Approved",
        ownershipType: i % 3 === 0 ? "agent" : "owner",
        roadWidthFt: 24 + i * 3,
        possessionStatus: possession[(i - 1) % possession.length],
        landmark: `${district} Bus Stand ${i} km`,
        amenities: ["Blacktop Road", "Street Lights", "Drainage", "Nearby School"],
        description: `Professionally listed plot in ${district} with verified records and fast registration support.`,
        sellerName: seller.name,
        sellerPhone: seller.phone,
        sellerEmail: seller.email,
        userId: user?._id || null,
        status: "approved",
      });
      index += 1;
    }
  });

  return docs;
};

const upsertUsers = async () => {
  const usersByEmail = new Map();
  for (const seller of sellers) {
    let user = await User.findOne({ email: seller.email });
    if (!user) {
      user = await User.create({
        name: seller.name,
        email: seller.email,
        phone: seller.phone,
        password: seller.password,
      });
    } else {
      user.name = seller.name;
      user.phone = seller.phone;
      user.password = seller.password;
      await user.save();
    }
    usersByEmail.set(seller.email, user);
  }
  return usersByEmail;
};

const seed = async () => {
  await connectDB();
  const usersByEmail = await upsertUsers();

  await Listing.deleteMany({ title: { $regex: "^PF Seed " } });
  const docs = buildListings(usersByEmail);
  await Listing.insertMany(docs);

  console.log(`Seeded ${docs.length} approved listings (3 per district).`);
  console.log("Seller credentials:");
  sellers.forEach((seller) => {
    console.log(`${seller.email} | ${seller.password}`);
  });
  process.exit(0);
};

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
