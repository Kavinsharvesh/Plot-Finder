const axios = require('axios');
const fs = require('fs');

async function testApi() {
    try {
        const response = await axios.post(
            'https://housing-api.p.rapidapi.com/scrapers/api/housing/property/listing-by-url',
            { url: 'https://housing.com/in/buy/projects/goregaon_east?page=3' },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'x-rapidapi-host': 'housing-api.p.rapidapi.com',
                    'x-rapidapi-key': '7657f0c749mshff646ee2335101cp1ee36bjsn3d30425728c2',
                },
            }
        );
        fs.writeFileSync('test-output.json', JSON.stringify(response.data, null, 2));
        console.log('Saved to test-output.json');
    } catch (err) {
        console.error(err.response ? err.response.data : err.message);
    }
}

testApi();
