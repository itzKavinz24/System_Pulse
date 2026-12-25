export const checkHealth = (req, res) => {
    res.status(200).json({
        success: true,
        status: "OK",
        message: "SystemPulse backend is running",
        timestamp: new Date()
    });
};