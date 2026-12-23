"use client";

import * as React from "react";
import { useState, useId, useEffect } from "react";
import { Slot } from "@radix-ui/react-slot";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cva, type VariantProps } from "class-variance-authority";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { message, setLocale, translateText, useLocale } from "@/i18n/core";
import LanguageFlag from "@/language-flag";
import "./auth-fuse.css";

export interface TypewriterProps {
  text: string | string[];
  speed?: number;
  cursor?: string;
  loop?: boolean;
  deleteSpeed?: number;
  delay?: number;
  className?: string;
}
export function Typewriter({
  text,
  speed = 100,
  cursor = "|",
  loop = false,
  deleteSpeed = 50,
  delay = 1500,
  className,
}: TypewriterProps) {
  const locale = useLocale();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [textArrayIndex, setTextArrayIndex] = useState(0);
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const signature = JSON.stringify(text);
  const textArray = Array.isArray(text) ? text : [text];
  const currentText = translateText(textArray[textArrayIndex] || "", locale);
  const graphemes = Array.from(
    new Intl.Segmenter(locale, { granularity: "grapheme" }).segment(currentText),
    (part) => part.segment,
  );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    setCurrentIndex(0);
    setIsDeleting(false);
    setTextArrayIndex(0);
  }, [signature, locale]);
  useEffect(() => {
    if (!currentText || reduced) return;
    if (!isDeleting && currentIndex >= graphemes.length && !loop) return;
    const timeout = setTimeout(
      () => {
        if (!isDeleting) {
          if (currentIndex < graphemes.length) setCurrentIndex((index) => index + 1);
          else setIsDeleting(true);
        } else if (currentIndex > 0) setCurrentIndex((index) => index - 1);
        else {
          setIsDeleting(false);
          setTextArrayIndex((index) => (index + 1) % textArray.length);
        }
      },
      !isDeleting && currentIndex >= graphemes.length ? delay : isDeleting ? deleteSpeed : speed,
    );
    return () => clearTimeout(timeout);
  }, [
    currentIndex,
    isDeleting,
    currentText,
    graphemes.length,
    loop,
    speed,
    deleteSpeed,
    delay,
    reduced,
    textArray.length,
  ]);
  return (
    <span className={className} data-i18n="off">
      <span aria-hidden="true" data-i18n="off">
        {reduced ? currentText : graphemes.slice(0, currentIndex).join("")}
        <span className="animate-pulse">{cursor}</span>
      </span>
      <span className="sr-only" data-i18n="off">
        {currentText}
      </span>
    </span>
  );
}

const labelVariants = cva(
  "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
);
const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> & VariantProps<typeof labelVariants>
>(({ className, children, ...props }, ref) => {
  const locale = useLocale();
  return (
    <LabelPrimitive.Root ref={ref} className={cn(labelVariants(), className)} {...props}>
      {typeof children === "string" ? translateText(children, locale) : children}
    </LabelPrimitive.Root>
  );
});
Label.displayName = LabelPrimitive.Root.displayName;
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-input dark:border-input/50 bg-background hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary-foreground/60 underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-12 rounded-md px-6",
        icon: "h-8 w-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);
interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";
const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-lg border border-input dark:border-input/50 bg-background px-3 py-3 text-sm text-foreground shadow-sm shadow-black/5 transition-shadow placeholder:text-muted-foreground/70 focus-visible:bg-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Input.displayName = "Input";
export interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}
const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, label, ...props }, ref) => {
    const id = useId();
    const [showPassword, setShowPassword] = useState(false);
    return (
      <div className="grid w-full items-center gap-2">
        {label && <Label htmlFor={id}>{label}</Label>}
        <div className="relative">
          <Input
            id={id}
            type={showPassword ? "text" : "password"}
            className={cn("pe-10", className)}
            ref={ref}
            {...props}
          />
          <button
            type="button"
            onClick={() => setShowPassword((previous) => !previous)}
            className="absolute inset-y-0 end-0 flex h-full w-10 items-center justify-center text-muted-foreground/80 transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    );
  },
);
PasswordInput.displayName = "PasswordInput";

function SignInForm({ onSubmit }: { onSubmit?: () => void }) {
  const handleSignIn = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit?.();
  };
  return (
    <form onSubmit={handleSignIn} noValidate autoComplete="on" className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-2xl font-bold">Sign in to your account</h1>
        <p className="text-balance text-sm text-muted-foreground">
          Enter your email below to sign in
        </p>
      </div>
      <div className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="m@example.com"
            autoComplete="email"
          />
        </div>
        <PasswordInput
          name="password"
          label="Password"
          autoComplete="current-password"
          placeholder="Password"
        />
        <Button type="submit" variant="default" className="mt-2 auth-sign-in">
          Sign In
        </Button>
      </div>
    </form>
  );
}
function SignUpForm({ onSubmit }: { onSubmit?: () => void }) {
  const handleSignUp = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit?.();
  };
  return (
    <form onSubmit={handleSignUp} noValidate autoComplete="on" className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-2xl font-bold">Create an account</h1>
        <p className="text-balance text-sm text-muted-foreground">
          Enter your details below to sign up
        </p>
      </div>
      <div className="grid gap-4">
        <div className="grid gap-1">
          <Label htmlFor="name">Full Name</Label>
          <Input id="name" name="name" type="text" placeholder="John Doe" autoComplete="name" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="m@example.com"
            autoComplete="email"
          />
        </div>
        <PasswordInput
          name="password"
          label="Password"
          autoComplete="new-password"
          placeholder="Password"
        />
        <Button type="submit" variant="outline" className="mt-2">
          Sign Up
        </Button>
      </div>
    </form>
  );
}
function AuthFormContainer({
  isSignIn,
  onToggle,
  onSignIn,
  onSignUp,
  onGoogle,
}: {
  isSignIn: boolean;
  onToggle: () => void;
  onSignIn?: () => void;
  onSignUp?: () => void;
  onGoogle?: () => void;
}) {
  return (
    <div className="mx-auto grid w-[350px] max-w-full gap-2">
      {isSignIn ? <SignInForm onSubmit={onSignIn} /> : <SignUpForm onSubmit={onSignUp} />}
      <div className="text-center text-sm">
        {isSignIn ? "Don't have an account?" : "Already have an account?"}{" "}
        <Button type="button" variant="link" className="pl-1 text-foreground" onClick={onToggle}>
          {isSignIn ? "Sign up" : "Sign in"}
        </Button>
      </div>
      <div className="relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t after:border-border">
        <span className="relative z-10 bg-background px-2 text-muted-foreground">
          Or continue with
        </span>
      </div>
      <Button variant="outline" type="button" onClick={onGoogle}>
        <img src="/auth/google.svg" alt="Google icon" className="mr-2 h-4 w-4" />
        Continue with Google
      </Button>
    </div>
  );
}
interface AuthContentProps {
  image?: { src: string; alt: string };
  quote?: { text: string; author: string };
}
export interface AuthUIProps {
  signInContent?: AuthContentProps;
  signUpContent?: AuthContentProps;
  onSignIn?: () => void;
  onSignUp?: () => void;
  onGoogle?: () => void;
}
const defaultSignInContent = {
  image: {
    src: "/auth/blue-geometry.jpg",
    alt: "Minimal blue geometric forms on a dark background",
  },
  quote: { text: "Every transaction. A clearer view.", author: "LMPS Secure" },
};
const defaultSignUpContent = {
  image: defaultSignInContent.image,
  quote: { text: "Connected banks. Confident monitoring.", author: "LMPS Secure" },
};

function AuthLocaleSwitcher() {
  const locale = useLocale();
  return (
    <div className="auth-locale" role="group" aria-label="Language">
      {(
        [
          { code: "lo", label: message("Language name Lao", "en") },
          { code: "en", label: message("Language name English", "en") },
        ] as const
      ).map((language) => (
        <button
          key={language.code}
          type="button"
          lang={language.code}
          aria-pressed={locale === language.code}
          onClick={() => setLocale(language.code)}
        >
          <LanguageFlag locale={language.code} />
          <span data-i18n="off">{language.label}</span>
        </button>
      ))}
    </div>
  );
}

export function AuthUI({
  signInContent = {},
  signUpContent = {},
  onSignIn,
  onSignUp,
  onGoogle,
}: AuthUIProps) {
  const [isSignIn, setIsSignIn] = useState(true);
  const finalSignInContent = {
    image: { ...defaultSignInContent.image, ...signInContent.image },
    quote: { ...defaultSignInContent.quote, ...signInContent.quote },
  };
  const finalSignUpContent = {
    image: { ...defaultSignUpContent.image, ...signUpContent.image },
    quote: { ...defaultSignUpContent.quote, ...signUpContent.quote },
  };
  const currentContent = isSignIn ? finalSignInContent : finalSignUpContent;
  return (
    <div className="auth-fuse dark">
      <div className="w-full min-h-screen md:grid md:grid-cols-2">
        <div className="relative flex min-h-screen items-center justify-center px-6 py-24 md:min-h-0 md:h-auto md:px-0">
          <AuthLocaleSwitcher />
          <AuthFormContainer
            isSignIn={isSignIn}
            onToggle={() => setIsSignIn((previous) => !previous)}
            onSignIn={onSignIn}
            onSignUp={onSignUp}
            onGoogle={onGoogle}
          />
        </div>
        <div className="auth-artwork">
          <img
            className="auth-artwork-image"
            src={currentContent.image.src}
            alt={currentContent.image.alt}
            decoding="async"
            fetchPriority="high"
          />
          <div className="auth-artwork-shade" aria-hidden="true" />
          <div className="auth-artwork-caption">
            <blockquote className="space-y-2 text-center text-foreground">
              <p className="text-lg font-medium">
                “
                <Typewriter
                  key={currentContent.quote.text}
                  text={currentContent.quote.text}
                  speed={60}
                />
                ”
              </p>
              <cite className="block text-sm font-light text-muted-foreground not-italic">
                — {currentContent.quote.author}
              </cite>
            </blockquote>
          </div>
        </div>
      </div>
    </div>
  );
}
export default AuthUI;
