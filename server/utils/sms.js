const sendPhoneOtp = async ({ phone, otp }) => {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;

    if (accountSid && authToken && fromNumber) {
        const body = new URLSearchParams({
            To: `+91${phone}`,
            From: fromNumber,
            Body: `Your PlotsFinder OTP is ${otp}. It is valid for 10 minutes.`,
        });

        const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
            method: 'POST',
            headers: {
                Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body,
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`SMS delivery failed: ${errorText || response.statusText}`);
        }

        return { delivery: 'sms' };
    }

    console.log(`[Signup OTP] ${phone}: ${otp}`);
    return {
        delivery: 'simulated',
        debugOtp: process.env.NODE_ENV !== 'production' ? otp : undefined,
    };
};

module.exports = { sendPhoneOtp };
