import { ApiError } from "../utils/apiError.js";

export const notFound = (req, res, next) => {
    next(new ApiError(404, `Not Found: ${req.method} ${req.originalUrl}`))
};

export const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal Server Error";

    if (err.name === "CastError") {
        statusCode = 400;
        message: `Invalid ${err.path}: ${err.value}`;
    }

    if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyValue || {})[0];
        message = `Duplicate entry for field: ${field}`;
    }

    if (err.name === "ValidationError") {
        statusCode = 400;
        message = Object.values(err.errors).map((e) => e.message).join(", ");
    }

    if (process.env.NODE_ENV !== "production" && statusCode === 500) {
        console.error(err);
    }

    res.status(statusCode).json({
        success: false,
        message,
        ...(process.env.NODE_ENV !== "production" && statusCode == 500 ? { stack: err.stack } : {}),
    });
};