export type TBusinessCategory = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  image?: string;
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: Date;
  updatedAt?: Date;
};

export type TBusinessCategoryResponse = {
  _id: string;
  name: {
    en?: string;
    pt?: string;
  };
  slug: string;
  description?: string;
  icon?: string;
  image?: string;
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: Date;
  updatedAt?: Date;
};

/** Food or Drinks (backend, 28 Nov 2026). Older categories have none yet. */
export type TCategoryClassification = "FOOD" | "DRINKS";

export type TProductCategory = {
  _id: string;
  name: {
    en?: string;
    pt?: string;
  };
  slug: string;
  description?: string;
  image?: string;
  icon?: string;
  businessCategoryId: string;
  classification?: TCategoryClassification | null;
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: Date;
  updatedAt?: Date;
};

export type TProductCategoryResponse = {
  _id: string;
  name: {
    en?: string;
    pt?: string;
  };
  slug: string;
  description?: string;
  image?: string;
  icon?: string;
  businessCategoryId: {
    name: {
      en: string;
      pt: string;
    }
  },
  classification?: TCategoryClassification | null;
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: Date;
  updatedAt?: Date;
};

export type TBusinessCategoryQueryParams = {
  limit?: number;
  page?: number;
  searchTerm?: string;
  sortBy?: string;
  status?: string;
};

export type TProductCategoryQueryParams = {
  limit?: number;
  page?: number;
  searchTerm?: string;
  sortBy?: string;
  status?: string;
};
