import {whatsappPhone} from "./whatsapp-shared";
export type FieldIssue="required"|"name"|"email"|"phone";
export function validCustomerName(value:string){return value.trim().length<=120 && /^[\p{L}\p{M}][\p{L}\p{M}\s.'’\-]*$/u.test(value.trim());}
export function validCheckoutEmail(value:string){return value.length<=254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value.trim());}
export function contactIssues(value:{name:string;email:string;phone:string}) {
  return {
    name:!value.name.trim()?"required":!validCustomerName(value.name)?"name":undefined,
    email:!value.email.trim()?"required":!validCheckoutEmail(value.email)?"email":undefined,
    phone:!value.phone.trim()?"required":!whatsappPhone(value.phone)?"phone":undefined,
  } as Record<"name"|"email"|"phone",FieldIssue|undefined>;
}
export function checkoutFieldMessage(issue:FieldIssue|undefined,label:string,ar=false){
  if(!issue)return "";
  if(issue==="required")return ar?`يرجى إدخال ${label}.`:`Please fill in ${label.toLowerCase()}.`;
  if(issue==="name")return ar?"استخدم حروفاً للاسم، دون أرقام أو رموز خاصة.":"Please enter a name using letters, without numbers.";
  if(issue==="email")return ar?"يرجى إدخال بريد إلكتروني صحيح.":"Please enter a valid email address.";
  return ar?"يرجى إدخال رقم هاتف صحيح مع رمز الدولة.":"Please enter a valid phone number with its country code.";
}
