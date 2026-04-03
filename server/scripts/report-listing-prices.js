require("dotenv").config();
const mongoose = require("mongoose");
const Listing = require("../models/Listing");

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);

  const [stats] = await Listing.aggregate([
    {
      $group: {
        _id: null,
        count: { $sum: 1 },
        min: { $min: "$priceLakhs" },
        max: { $max: "$priceLakhs" },
        avg: { $avg: "$priceLakhs" },
      },
    },
  ]);

  const sample = await Listing.find({}, "title price priceLakhs")
    .sort({ createdAt: 1 })
    .limit(3)
    .lean();

  console.log(
    JSON.stringify(
      {
        stats: stats || null,
        sample,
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
