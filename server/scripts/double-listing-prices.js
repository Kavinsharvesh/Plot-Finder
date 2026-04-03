require("dotenv").config();
const mongoose = require("mongoose");
const Listing = require("../models/Listing");

function formatLakhsPrice(priceLakhs) {
  return `Rs ${priceLakhs.toFixed(1)} Lakhs`;
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);

  const listings = await Listing.find({}, "_id price priceLakhs").lean();
  if (listings.length === 0) {
    console.log("No listings found.");
    return;
  }

  const operations = listings.map((listing) => {
    const currentLakhs = Number(listing.priceLakhs || 0);
    const doubledLakhs = Number((currentLakhs * 2).toFixed(1));

    return {
      updateOne: {
        filter: { _id: listing._id },
        update: {
          $set: {
            priceLakhs: doubledLakhs,
            price: formatLakhsPrice(doubledLakhs),
          },
        },
      },
    };
  });

  const result = await Listing.bulkWrite(operations);
  const updatedCount = result.modifiedCount ?? result.matchedCount ?? listings.length;

  console.log(
    JSON.stringify(
      {
        totalListings: listings.length,
        updatedCount,
      },
      null,
      2
    )
  );
}

main()
  .catch((error) => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
