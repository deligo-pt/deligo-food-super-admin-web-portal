import { TResponse } from "@/types";
import { isRedirectError } from "next/dist/client/components/redirect-error";

/** `errorKey` from an error body: at the top, or under `err`. */
const errorKeyOf = (body: unknown): string | undefined => {
  const b = body as { errorKey?: unknown; err?: { errorKey?: unknown } } | null | undefined;
  const key = b?.errorKey ?? b?.err?.errorKey;
  return typeof key === "string" ? key : undefined;
};

export const catchAsync = async <T>(
  fn: () => Promise<TResponse<T>>,
  customSuccessMsg?: string,
  customErrMsg?: string,
) => {
  try {
    const result = await fn();

    const response = {
      statusCode: result.statusCode,
      success: true,
      data: null,
      message: result.message || customSuccessMsg,
      meta: undefined,
      error: undefined,
    };

    if (result.success) {
      return {
        ...response,
        data: result.data,
        meta: result.meta,
      };
    }

    console.log(result);
    return {
      ...response,
      success: false,
      message: result.message,
      data: "errorSources" in result && {
        errorSources: result.errorSources ? result.errorSources : null
      },
      error: result.error,
      // The backend's machine-readable reason (e.g. GROUP_ALREADY_EXISTS),
      // so a screen can react to it rather than to the wording.
      errorKey: errorKeyOf(result),
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    console.log(error);

    if (isRedirectError(error)) {
      throw error;
    }

    return {
      statusCode: error?.response?.status,
      success: false,
      data: error?.response?.data || error?.data || null,
      message: error?.response?.data?.message || error?.message || customErrMsg,
      error: error?.response?.data?.error,
      meta: undefined,
      errorKey: errorKeyOf(error?.response?.data),
    };
  }
};
