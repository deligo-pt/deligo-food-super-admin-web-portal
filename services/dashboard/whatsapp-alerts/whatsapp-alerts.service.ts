"use server";

import { serverRequest } from "@/lib/serverFetch";
import { TResponse } from "@/types";
import {
  TWhatsAppFieldError,
  TWhatsAppSettings,
  TWhatsAppSettingsUpdate,
} from "@/types/whatsapp-alerts.type";
import { AxiosError } from "axios";
import { isRedirectError } from "next/dist/client/components/redirect-error";

type TErrorBody = { message?: string; errorSources?: TWhatsAppFieldError[] };

const readError = (error: unknown) => {
  // A signed-out admin is sent to the login page by serverRequest
  if (isRedirectError(error)) throw error;

  const body = (error as AxiosError<TErrorBody>)?.response?.data;
  return {
    message: body?.message || "",
    errors: Array.isArray(body?.errorSources) ? body.errorSources : [],
  };
};

/** `data` is null when the settings couldn't be loaded. */
export const getWhatsAppSettingsReq = async (): Promise<{
  data: TWhatsAppSettings | null;
  message: string;
}> => {
  try {
    const result = (await serverRequest.get(
      "/globalSettings/whatsapp",
    )) as TResponse<TWhatsAppSettings>;

    return { data: result?.data ?? null, message: result?.message || "" };
  } catch (error) {
    return { data: null, message: readError(error).message };
  }
};

export const updateWhatsAppSettingsReq = async (
  payload: TWhatsAppSettingsUpdate,
): Promise<{
  success: boolean;
  message: string;
  errors: TWhatsAppFieldError[];
}> => {
  try {
    const result = (await serverRequest.patch("/globalSettings/whatsapp", {
      data: payload,
    })) as TResponse<TWhatsAppSettings>;

    return {
      success: !!result?.success,
      message: result?.message || "",
      errors: [],
    };
  } catch (error) {
    return { success: false, ...readError(error) };
  }
};
