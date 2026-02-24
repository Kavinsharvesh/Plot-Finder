// Pagination helper utility

const paginate = async (Model, query, options = {}) => {
    const page = parseInt(options.page) || 1;
    const limit = parseInt(options.limit) || 10;
    const skip = (page - 1) * limit;
    const sort = options.sort || { createdAt: -1 };
    const populate = options.populate || null;

    // Build filter from query
    const filter = { ...query };

    // Build query
    let queryBuilder = Model.find(filter).sort(sort).skip(skip).limit(limit);
    
    // Add populate if specified
    if (populate) {
        if (typeof populate === 'string') {
            queryBuilder = queryBuilder.populate(populate);
        } else if (Array.isArray(populate)) {
            populate.forEach(pop => {
                if (typeof pop === 'string') {
                    queryBuilder = queryBuilder.populate(pop);
                } else {
                    queryBuilder = queryBuilder.populate(pop.path, pop.select);
                }
            });
        } else {
            queryBuilder = queryBuilder.populate(populate.path, populate.select);
        }
    }

    // Execute query with pagination
    const [data, total] = await Promise.all([
        queryBuilder,
        Model.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return {
        data,
        pagination: {
            page,
            limit,
            total,
            totalPages,
            hasNextPage,
            hasPrevPage,
        },
    };
};

module.exports = { paginate };

