"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { login, register as registerUser, getMe } from "@/lib/api/auth";
import { upsertMyClientProfile } from "@/lib/api/clients";
import { getApiErrorMessage } from "@/lib/api/apiClient";
import { useAuthStore } from "@/lib/auth/auth.store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { toast } from "sonner";

const loginSchema = z.object({
  email: z.string().email("Correo inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});
type LoginValues = z.infer<typeof loginSchema>;

const registerSchema = z
  .object({
    firstName: z.string().min(2, "Ingresá tu nombre").max(80, "Máximo 80 caracteres"),
    lastName: z.string().min(2, "Ingresá tu apellido").max(80, "Máximo 80 caracteres"),
    document: z
      .string()
      .transform((v) => v.replace(/[\s.]/g, "").trim())
      .refine((v) => /^\d{7,9}$/.test(v), {
        message: "Ingresá un DNI válido (7 a 9 dígitos numéricos)",
      })
      .refine((v) => !/^(\d)\1{4,}$/.test(v), {
        message: "Ingresá un número de DNI válido",
      }),
    email: z.string().email("Correo inválido").max(150),
    password: z.string().min(6, "Mínimo 6 caracteres").max(100),
    confirmPassword: z.string().min(6, "Confirmá tu contraseña").max(100),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });
type RegisterValues = z.infer<typeof registerSchema>;

export default function LoginPage() {
  const router = useRouter();
  const setToken = useAuthStore((s) => s.setToken);
  const setMe = useAuthStore((s) => s.setMe);
  const [mode, setMode] = useState<"login" | "register">("login");

  const loginForm = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });
  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  async function onLoginSubmit(values: LoginValues) {
    try {
      const token = await login(values.email, values.password);
      setToken(token);

      const me = await getMe();
      setMe(me);

      const target =
        me.role === "ADMIN"
          ? "/admin/dashboard"
          : me.role === "PROVIDER"
            ? "/provider/agenda"
            : "/client/booking";

      toast.success("¡Bienvenido a TurnoSalud!");
      router.replace(target);
    } catch (err: any) {
      toast.error("Error al iniciar sesión", {
        description: getApiErrorMessage(
          err,
          "Revisá tus credenciales e intentá de nuevo.",
        ),
      });
    }
  }

  async function onRegisterSubmit(values: RegisterValues) {
    try {
      const token = await registerUser(values.email, values.password);
      setToken(token);

      try {
        await upsertMyClientProfile({
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          document: values.document.replace(/[\s.]/g, "").trim(),
        });
      } catch (profileErr: any) {
        toast.warning(
          getApiErrorMessage(
            profileErr,
            "Cuenta creada, pero completá tu DNI desde Mi Perfil.",
          ),
        );
      }

      const me = await getMe();
      setMe(me);

      toast.success("¡Cuenta creada con éxito! Bienvenido a TurnoSalud.");
      router.replace("/client/booking");
    } catch (error: any) {
      toast.error("No se pudo crear la cuenta", {
        description: getApiErrorMessage(
          error,
          "Verificá si el correo ya está registrado.",
        ),
      });
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/40 p-4 sm:p-6 gap-6">
      <div className="md:absolute md:top-6 md:left-6">
        <BrandLogo size="lg" />
      </div>

      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="space-y-3 text-center">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-muted">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`py-2 text-sm font-medium rounded-md transition-colors ${
                mode === "login"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`py-2 text-sm font-medium rounded-md transition-colors ${
                mode === "register"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Crear Cuenta
            </button>
          </div>

          <CardTitle className="text-2xl font-bold tracking-tight pt-1">
            {mode === "login" ? "Ingresá a tu cuenta" : "Registro de Paciente"}
          </CardTitle>
          <CardDescription>
            {mode === "login"
              ? "Ingresá tu correo y contraseña para continuar"
              : "Completá tus datos para empezar a reservar turnos"}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {mode === "login" ? (
            <form
              noValidate
              className="space-y-4"
              onSubmit={loginForm.handleSubmit(onLoginSubmit)}
            >
              <div className="space-y-2">
                <Label htmlFor="login-email">Correo electrónico</Label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder="paciente@gmail.com"
                  {...loginForm.register("email")}
                />
                {loginForm.formState.errors.email && (
                  <p className="text-xs text-destructive">
                    {loginForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="login-password">Contraseña</Label>
                <PasswordInput
                  id="login-password"
                  autoComplete="current-password"
                  {...loginForm.register("password")}
                />
                {loginForm.formState.errors.password && (
                  <p className="text-xs text-destructive">
                    {loginForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button
                className="w-full mt-2"
                size="lg"
                type="submit"
                disabled={loginForm.formState.isSubmitting}
              >
                {loginForm.formState.isSubmitting ? "Iniciando..." : "Entrar"}
              </Button>
            </form>
          ) : (
            <form
              noValidate
              className="space-y-3.5"
              onSubmit={registerForm.handleSubmit(onRegisterSubmit)}
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-firstName">Nombre</Label>
                  <Input
                    id="reg-firstName"
                    placeholder="Juan"
                    {...registerForm.register("firstName")}
                  />
                  {registerForm.formState.errors.firstName && (
                    <p className="text-xs text-destructive">
                      {registerForm.formState.errors.firstName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-lastName">Apellido</Label>
                  <Input
                    id="reg-lastName"
                    placeholder="Pérez"
                    {...registerForm.register("lastName")}
                  />
                  {registerForm.formState.errors.lastName && (
                    <p className="text-xs text-destructive">
                      {registerForm.formState.errors.lastName.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-document">DNI</Label>
                <Input
                  id="reg-document"
                  inputMode="numeric"
                  maxLength={9}
                  placeholder="Ej. 40123456 (sin puntos)"
                  {...registerForm.register("document")}
                />
                {registerForm.formState.errors.document && (
                  <p className="text-xs text-destructive">
                    {registerForm.formState.errors.document.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-email">Correo electrónico</Label>
                <Input
                  id="reg-email"
                  type="email"
                  placeholder="tu@correo.com"
                  {...registerForm.register("email")}
                />
                {registerForm.formState.errors.email && (
                  <p className="text-xs text-destructive">
                    {registerForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-password">Contraseña</Label>
                  <PasswordInput
                    id="reg-password"
                    autoComplete="new-password"
                    {...registerForm.register("password")}
                  />
                  {registerForm.formState.errors.password && (
                    <p className="text-xs text-destructive">
                      {registerForm.formState.errors.password.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-confirm">Confirmar</Label>
                  <PasswordInput
                    id="reg-confirm"
                    autoComplete="new-password"
                    {...registerForm.register("confirmPassword")}
                  />
                  {registerForm.formState.errors.confirmPassword && (
                    <p className="text-xs text-destructive">
                      {registerForm.formState.errors.confirmPassword.message}
                    </p>
                  )}
                </div>
              </div>

              <Button
                className="w-full mt-2"
                size="lg"
                type="submit"
                disabled={registerForm.formState.isSubmitting}
              >
                {registerForm.formState.isSubmitting
                  ? "Creando cuenta..."
                  : "Registrarme"}
              </Button>
            </form>
          )}
        </CardContent>

        <CardFooter className="flex justify-center text-xs text-muted-foreground border-t p-4">
          {mode === "login"
            ? "¿Sos profesional? Tu cuenta es creada por el administrador."
            : "¿Ya tenés cuenta? Cambiá a la pestaña Iniciar Sesión."}
        </CardFooter>
      </Card>
    </div>
  );
}
