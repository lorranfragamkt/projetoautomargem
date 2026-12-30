export const currency=(value:string|number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(value)||0);
export const dateBR=(value:string)=>new Intl.DateTimeFormat('pt-BR').format(new Date(value+'T00:00:00'));
export const percent=(value:string|number)=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(Number(value)||0)+'%';
