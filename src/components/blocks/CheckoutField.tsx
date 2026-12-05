import type {ReactNode} from "react";
export function CheckoutField({id,label,error,required,children,className=""}:{id:string;label:string;error?:string;required?:boolean;children:ReactNode;className?:string}){
  return <div className={`checkout-field ${className}`} data-invalid={!!error}><label htmlFor={id}>{label}{required?" *":""}</label>{children}{error&&<p id={`${id}-error`} className="checkout-field-error" role="alert">{error}</p>}</div>;
}
