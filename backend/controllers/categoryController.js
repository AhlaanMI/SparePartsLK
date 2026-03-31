const Category = require("../models/Category");
const ApiError = require("../utils/ApiError");
const { successResponse } = require("../utils/response");

const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().populate("parent", "name");
    successResponse(res, 200, "Categories retrieved", categories);
  } catch (error) {
    next(error);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const category = await Category.create(req.body);
    successResponse(res, 201, "Category created", category);
  } catch (error) {
    next(error);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!category) throw ApiError.notFound("Category not found");
    successResponse(res, 200, "Category updated", category);
  } catch (error) {
    next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) throw ApiError.notFound("Category not found");
    successResponse(res, 204, "Category deleted", null);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
