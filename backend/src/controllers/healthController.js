export const checkHealth = (req, res) => {

    res.status(200).json({
        success: true,
        message: "SystemPulse backend is running",
        timestamp: new Date()
    });

};