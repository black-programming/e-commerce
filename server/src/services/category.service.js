import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { slugify } from '../utils/slug.js';

export async function listCategories({ includeInactive = false } = {}) {
  const where = {
    deletedAt: null,
    ...(includeInactive ? {} : { isActive: true }),
  };

  return prisma.category.findMany({
    where,
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: {
          products: { where: { deletedAt: null, isActive: true } },
        },
      },
      children: {
        where: { deletedAt: null },
        select: { id: true, name: true, slug: true, isActive: true },
      },
    },
  });
}

export async function getCategoryById(id) {
  const category = await prisma.category.findFirst({
    where: { id, deletedAt: null },
    include: {
      parent: { select: { id: true, name: true, slug: true } },
      children: {
        where: { deletedAt: null },
        select: { id: true, name: true, slug: true, isActive: true },
      },
      _count: {
        select: {
          products: { where: { deletedAt: null, isActive: true } },
        },
      },
    },
  });

  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  return category;
}

export async function createCategory(data) {
  const slug = data.slug ? slugify(data.slug) : slugify(data.name);

  const duplicate = await prisma.category.findFirst({
    where: {
      OR: [
        { slug },
        { name: { equals: data.name, mode: 'insensitive' }, deletedAt: null },
      ],
    },
  });

  if (duplicate) {
    throw new ApiError(409, 'A category with this name or slug already exists.');
  }

  if (data.parentId) {
    const parent = await prisma.category.findFirst({
      where: { id: data.parentId, deletedAt: null },
    });
    if (!parent) {
      throw new ApiError(404, 'Parent category not found.');
    }
  }

  return prisma.category.create({
    data: {
      name: data.name,
      slug,
      description: data.description ?? null,
      imageUrl: data.imageUrl ?? null,
      parentId: data.parentId ?? null,
      isActive: data.isActive ?? true,
    },
  });
}

export async function updateCategory(id, data) {
  const existing = await prisma.category.findFirst({
    where: { id, deletedAt: null },
  });

  if (!existing) {
    throw new ApiError(404, 'Category not found.');
  }

  if (data.parentId && data.parentId === id) {
    throw new ApiError(400, 'A category cannot be its own parent.');
  }

  const nextSlug = data.slug
    ? slugify(data.slug)
    : data.name
      ? slugify(data.name)
      : existing.slug;

  if (nextSlug !== existing.slug || data.name) {
    const duplicate = await prisma.category.findFirst({
      where: {
        id: { not: id },
        deletedAt: null,
        OR: [
          { slug: nextSlug },
          ...(data.name ? [{ name: { equals: data.name, mode: 'insensitive' } }] : []),
        ],
      },
    });
    if (duplicate) {
      throw new ApiError(409, 'Another category with this name or slug already exists.');
    }
  }

  return prisma.category.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      slug: nextSlug,
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
      ...(data.parentId !== undefined ? { parentId: data.parentId } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
  });
}

export async function deleteCategory(id) {
  const existing = await prisma.category.findFirst({
    where: { id, deletedAt: null },
  });

  if (!existing) {
    throw new ApiError(404, 'Category not found.');
  }

  const productCount = await prisma.product.count({
    where: { categoryId: id, deletedAt: null },
  });

  if (productCount > 0) {
    throw new ApiError(
      409,
      `Cannot delete category with ${productCount} active product(s). Reassign or delete them first.`
    );
  }

  await prisma.category.update({
    where: { id },
    data: {
      isActive: false,
      deletedAt: new Date(),
    },
  });
}
