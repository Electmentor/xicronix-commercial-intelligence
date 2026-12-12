import {openCaseWhatsapp,closeCaseWhatsapp} from './case-whatsapp.mjs';
import {openQuoteEditor,closeQuoteEditor} from './quote-editor.mjs?v=5';
import {createAssistant,buildAssistantContext} from './assistant.mjs?v=2.47.1';
import {radarState,radarStateLabels,radarTransition,renderRadarLifecycle} from './radar-lifecycle.mjs?v=2.47.1';
import {directorGeography} from './director-insights.mjs?v=20260927-v2.47.1';
import {escapeHTML as esc, filterRecords, money, metrics, priorities, taskUrgency, sortTasksByUrgency, csv, parseCsv, normalize} from './domain.mjs';

import {ADMIN, SELLER, effectiveWorkspace, workspaceKey, canAccessPage, canWriteModule, assignedUserId, scopeWorkspaceData} from './workspace.mjs';

import {DEMO_VERSION, DEMO_SELLERS, createDemoData, upgradeDemoData, mutateDemo, realOnly, localDay} from './demo.mjs?v=20260924-v2.41.16';
import {renderExecutive, filterExecutiveRows, EXECUTIVE_METHOD} from './executive.mjs?v=20260927-v2.47.1';
import {analyticsCSV} from './analytics.mjs';
import {renderPerformance, performanceCSV, performancePages} from './performance.mjs?v=2.47.1';
import {catalogDisplayName, calculateQuote} from './catalog.mjs';
import {MILESTONE_META,MOVEMENT_ACTIONS,ACTION_MILESTONE,milestoneLabel,milestonePercent,movementMilestoneHelp,renderMilestoneRail} from './commercial-core.mjs?v=20260923-v2.40.22';
import {renderSellerDashboard} from './seller-dashboard.mjs?v=20261011-cases';
import {caseRequestContext,caseInboundMail,caseUnconfirmedMailActivity,caseResponseProgress,caseOutboundStatus} from './case-attention.mjs';
import {buildCaseReply,caseReplyContext} from './case-reply.mjs';
import {renderDirectionCases,renderDirectionDetail,createDirectionController,caseError} from './case-direction.mjs';
import {crmClientConfig} from './crm-environment.mjs';
import {firstSaleReview} from './first-sale-review.mjs?v=1.0-experimental';

const $ = id => document.getElementById(id);
const CLIENT_BUILD='v2.49.1';
const SPLASH_STARTED_AT=performance.now();
const SPLASH_MIN_MS=450;
function startLarsonScanner(){
 const scanner=document.querySelector('.app-splash-larson');
 const leds=scanner?[...scanner.querySelectorAll('i')]:[];
 if(!leds.length)return;
 const duration=1350;
 const paint=()=>{
  const elapsed=performance.now()-SPLASH_STARTED_AT;
  const phase=(elapsed%duration)/duration;
  const center=phase<.5?phase*2*(leds.length-1):(2-phase*2)*(leds.length-1);
  leds.forEach((led,index)=>{
   const d=Math.abs(index-center);
   const strength=Math.max(0,1-d/14.5);
   const hot=Math.pow(strength,1.35);
   const r=Math.round(34+(255-34)*hot);
   const g=Math.round(0+10*hot);
   const b=Math.round(4+12*hot);
   led.style.setProperty('background',`rgb(${r},${g},${b})`,'important');
   led.style.setProperty('opacity',String(.28+.72*strength),'important');
   led.style.setProperty('box-shadow',strength>.03?`0 0 ${3+10*strength}px rgba(255,0,24,${.30+.70*strength}),0 0 ${7+22*strength}px rgba(255,0,24,${.18+.52*strength}),0 0 ${12+34*strength}px rgba(255,0,24,${.08+.28*strength})`:'none','important');
   const thickness=.10+2.25*Math.pow(strength,1.42);
   const widthScale=.70+.42*Math.pow(strength,1.18);
   led.style.setProperty('transform',`scaleY(${thickness}) scaleX(${widthScale})`,'important');
  });
  if(!$('appSplash')?.classList.contains('is-hidden'))requestAnimationFrame(paint);
 };
 requestAnimationFrame(paint);
}
startLarsonScanner();
function hideAppSplash(){
 const splash=$('appSplash');
 if(!splash||splash.classList.contains('is-hidden'))return;
 const finish=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>splash.classList.add('is-hidden')));
 const remaining=Math.max(0,SPLASH_MIN_MS-(performance.now()-SPLASH_STARTED_AT));
 if(remaining>0)setTimeout(finish,remaining);else finish();
}

const enums = {
 type:{UNIVERSITY:'Universidad',SCHOOL:'Colegio',INSTITUTE:'Instituto',CLINIC:'Clínica',HOSPITAL:'Hospital',COMPANY:'Empresa',GOVERNMENT:'Gobierno',RESEARCH_CENTER:'Centro de investigación',OTHER:'Otro'},
 status:{NEW:'Nuevo',RESEARCHING:'En investigación',CONTACT_PENDING:'Por contactar',CONTACTED:'Contactado',QUALIFIED:'Calificado',DISQUALIFIED:'Descartado',CONVERTED:'Convertido'},
 stage:{DETECTED:'Detectada',CONTACT_PENDING:'Por contactar',CONTACTED:'Contactada',QUALIFIED:'Calificada',OPPORTUNITY:'Oportunidad',PROPOSAL:'Propuesta',NEGOTIATION:'Negociación',WON:'Ganada',LOST:'Perdida'},
 decision_level:{UNKNOWN:'Sin identificar',USER:'Usuario',INFLUENCER:'Influyente',RECOMMENDER:'Recomendador',DECISION_MAKER:'Decisor',FINAL_APPROVER:'Aprobador final'},
 taskStatus:{PENDING:'Pendiente',IN_PROGRESS:'En curso',COMPLETED:'Completada',CANCELLED:'Cancelada',OVERDUE:'Vencida'},
 meetingStatus:{SCHEDULED:'Programada',CONFIRMED:'Confirmada',COMPLETED:'Realizada',CANCELLED:'Cancelada'},
 attendeeStatus:{NOT_SENT:'Sin invitación',NEEDS_ACTION:'Pendiente de respuesta',ACCEPTED:'Aceptada',TENTATIVE:'Tentativa',DECLINED:'Rechazada'},
 meetingMode:{ONLINE:'Virtual',ONSITE:'Presencial',PHONE:'Llamada'},
 deliverableDirection:{XICRONIX_TO_CLIENT:'Xicronix → cliente',CLIENT_TO_XICRONIX:'Cliente → Xicronix'},
 deliverableStatus:{PENDING:'Pendiente',DELIVERED:'Entregado',RECEIVED:'Recibido',CANCELLED:'Cancelado'},
 documentCategory:{
 INSTITUTIONAL_BROCHURES:'01 · Institucional y brochures',
 SOLUTIONS_TECHNICAL:'02 · Soluciones y fichas técnicas',
 REQUEST_DIAGNOSIS:'03 · Diagnósticos',
 PRESENTATIONS:'04 · Presentaciones',
 PROPOSALS_QUOTES:'05 · Cotizaciones y proformas',
 COMMERCIAL_PROPOSALS:'06 · Propuestas comerciales',
 CONTRACTS_AUTHORIZATIONS:'07 · Contratos y autorizaciones',
 IMPLEMENTATION_DELIVERY:'08 · Implementación y entrega',
 MANUALS_POSTSALE:'09 · Manuales y postventa',
 BILLING_PAYMENTS:'10 · Facturación y pagos'
},
 documentStatus:{DRAFT:'Borrador',CURRENT:'Vigente',SENT:'Enviado',SIGNED:'Firmado',REPLACED:'Reemplazado'},
 priority:{LOW:'Baja',MEDIUM:'Media',HIGH:'Alta',CRITICAL:'Crítica'},
 role:{ADMIN:'Administrador',MANAGER:'Responsable',SALES:'Comercial',VIEWER:'Solo lectura'},
 activityType:{WEB_FORM:'Formulario web',CALL:'Llamada',WHATSAPP:'WhatsApp',EMAIL:'Correo',MEETING:'Reunión',VISIT:'Visita',DEMO:'Demostración',PROPOSAL_SENT:'Propuesta enviada',FOLLOW_UP:'Seguimiento',NOTE:'Nota',OTHER:'Otro'},
 leadSource:{WEBSITE:'Formulario web',EMAIL:'Correo',WHATSAPP:'WhatsApp',CALL:'Llamada',REFERRAL:'Referido',EVENT:'Evento',OTHER:'Otro'},
 activityOutcome:{INTERESTED:'Interesado',FOLLOW_UP:'Requiere seguimiento',NO_RESPONSE:'Sin respuesta',NOT_INTERESTED:'No interesado',QUALIFIED:'Calificado',DISQUALIFIED:'No califica'},
 movementAction:MOVEMENT_ACTIONS,
 expenseCategory:{PERSONNEL:'Personal',MARKETING:'Marketing',OPERATIONS:'Operaciones',TECHNOLOGY:'Tecnología',OTHER:'Otros'},
 radarClass:{CRITICAL:'Crítica',HIGH:'Alta prioridad',POTENTIAL:'Potencial',OBSERVE:'En observación',DISCARD:'Descartada'},
 mailStatus:{NEW:'Nuevo',REVIEWED:'Revisado',LINKED:'Vinculado',ARCHIVED:'Archivado'},
 mailPriority:{CRITICAL:'Crítica',HIGH:'Alta',NORMAL:'Normal',LOW:'Baja'}
};
const f=(key,label,type='text',required=false,options=null)=>({key,label,type,required,options});
const transientFile={key:'_file',label:'Archivo / nueva versión',type:'file',required:false,transient:true};
const institution=f('institution_id','Institución','relation');
const contact=f('contact_id','Contacto','relation');
const followUp=[f('next_action','Próxima acción'),f('next_action_date','Fecha de seguimiento','datetime-local')];
const owner=f('owner_user_id','Responsable','relation');owner.adminOnly=true;
const assignee=f('assigned_to','Responsable','relation');assignee.adminOnly=true;
const cost=f('estimated_cost','Costo estimado (S/)','number');cost.adminOnly=true;
const catalogPrice=f('supplier_unit_price','Precio proveedor (USD)','number');catalogPrice.adminOnly=true;
const costRateKeys=new Set(['ad_valorem_rate','igv_rate','perception_rate','contingency_rate']);
const catalogProduct=f('catalog_product_id','Producto de catálogo','relation');
const costProfile=f('cost_profile_id','Perfil de costos','relation');costProfile.adminOnly=true;
const quantity=f('quantity','Cantidad','number');
const discount=f('discount_pct','Descuento negociado (%)','number');
const negotiatedPrice=f('negotiated_unit_price','Precio unitario negociado (USD)','number');
const supplierStatus={PROSPECT:'Prospecto',NEGOTIATING:'Negociando',ACTIVE:'Activo',PAUSED:'Pausado',ENDED:'Finalizado'};
const supplierLevel={STANDARD:'Estándar',PREFERRED:'Preferente',STRATEGIC:'Estratégico',EXCLUSIVE:'Exclusivo'};
const allianceStatus={EXPLORING:'Explorando',NEGOTIATING:'Negociando',ACTIVE:'Activa',PAUSED:'Pausada',ENDED:'Finalizada'};
const allianceType={COMMERCIAL:'Comercial',TECHNOLOGY:'Tecnológica',EDUCATION:'Educación',RESEARCH:'Investigación',DISTRIBUTION:'Distribución',INSTITUTIONAL:'Institucional',OTHER:'Otra'};
const modules={
 prospects:{label:'Prospectos',singular:'prospecto',filter:'operating_bucket',options:{ACTION_NOW:'Acción ahora',RESEARCH_FIRST:'Investigar primero',STRATEGIC_WATCH:'Vigilancia estratégica',MONITOR:'Monitorear',REVALIDATE:'Revalidar'},fields:[]},
 radar:{label:'Radar Comercial',singular:'señal radar',filter:'classification',options:enums.radarClass,fields:[]},
 mail:{label:'Correo Zoho',singular:'correo',filter:'status',options:enums.mailStatus,fields:[]},
 institutions:{label:'Instituciones',singular:'institución',filter:'type',options:enums.type,fields:[f('name','Nombre','text',true),f('type','Tipo','select',true,enums.type),f('ruc','RUC'),f('city','Ciudad'),f('country','País','text',true),f('address','Dirección'),f('email','Correo','email'),f('phone','Teléfono','tel'),f('website','Sitio web','url'),f('notes','Notas','textarea')]},
 contacts:{label:'Contactos',singular:'contacto',filter:'decision_level',options:enums.decision_level,fields:[f('first_name','Nombres','text',true),f('last_name','Apellidos'),institution,f('job_title','Cargo'),f('decision_level','Nivel de decisión','select',true,enums.decision_level),f('email','Correo','email'),f('phone','Teléfono','tel'),f('notes','Notas','textarea')]},
 leads:{label:'Prospectos',singular:'prospecto',filter:'status',options:enums.status,fields:[f('title','Título','text',true),institution,contact,f('source','Canal de origen','select',false,enums.leadSource),f('status','Estado','select',true,enums.status),f('estimated_value','Valor estimado (S/)','number'),f('score','Calificación manual (0–100)','number'),owner,...followUp]},
 quotes:{label:'Cotizaciones',singular:'cotización',filter:'status',options:{DRAFT:'Borrador',REVIEW:'En revisión',APPROVED:'Aprobada',SENT:'Enviada',ACCEPTED:'Aceptada',REJECTED:'Rechazada',EXPIRED:'Vencida'},fields:[f('opportunity_id','Oportunidad','relation',true),f('cost_profile_id','Perfil de costos','relation'),f('status','Estado','select',true,{DRAFT:'Borrador',REVIEW:'En revisión',APPROVED:'Aprobada',SENT:'Enviada',ACCEPTED:'Aceptada',REJECTED:'Rechazada',EXPIRED:'Vencida'}),f('currency','Moneda','select',true,{PEN:'Soles (PEN)'}),f('target_margin_pct','Margen objetivo (%)','number',true),f('minimum_margin_pct','Margen mínimo autorizado (%)','number',true),f('discount_pct','Descuento global (%)','number'),f('notes','Notas','textarea')]},
 opportunities:{label:'Oportunidades',singular:'oportunidad',filter:'stage',options:enums.stage,fields:[f('name','Nombre','text',true),institution,contact,catalogProduct,costProfile,quantity,discount,negotiatedPrice,f('stage','Etapa','select',true,enums.stage),f('value','Valor (S/)','number'),cost,owner,f('probability','Probabilidad manual (%)','number'),f('expected_close_date','Cierre esperado','date'),...followUp]},
 tasks:{label:'Tareas',singular:'tarea',filter:'status',options:enums.taskStatus,fields:[f('title','Título','text',true),f('lead_id','Prospecto','relation'),institution,contact,f('status','Estado','select',true,enums.taskStatus),f('priority','Importancia manual','select',true,enums.priority),f('due_at','Fecha límite','datetime-local'),assignee]},
 meetings:{label:'Agenda',singular:'reunión',filter:'status',options:enums.meetingStatus,fields:[f('title','Título','text',true),f('lead_id','Prospecto','relation'),institution,contact,f('status','Estado','select',true,enums.meetingStatus),f('attendee_status','Confirmación del cliente','select',true,enums.attendeeStatus),f('mode','Modalidad','select',true,enums.meetingMode),f('start_at','Inicio','datetime-local',true),f('end_at','Fin','datetime-local',true),f('location','Lugar / enlace'),owner,f('notes','Notas','textarea')]},
 deliverables:{label:'Entregables',singular:'entregable',filter:'status',options:enums.deliverableStatus,fields:[f('title','Entregable','text',true),f('lead_id','Prospecto','relation',true),institution,contact,f('direction','Responsable de entrega','select',true,enums.deliverableDirection),f('status','Estado','select',true,enums.deliverableStatus),f('due_at','Fecha comprometida','datetime-local'),f('completed_at','Fecha de entrega / recepción','datetime-local'),f('notes','Notas','textarea')]},
 documents:{label:'Repositorio comercial',singular:'documento',filter:'category',options:enums.documentCategory,fields:[f('title','Documento','text',true),f('lead_id','Prospecto','relation',true),institution,contact,f('category','Carpeta','select',true,enums.documentCategory),f('status','Estado documental','select',true,enums.documentStatus),f('document_date','Fecha del documento','date'),f('notes','Notas','textarea'),transientFile]},
 activities:{label:'Movimientos',singular:'movimiento',filter:'action_code',options:MOVEMENT_ACTIONS,fields:[f('lead_id','Prospecto','relation',true),institution,contact,f('action_code','Acción realizada','select',false,MOVEMENT_ACTIONS),f('type','Canal','select',true,enums.activityType),f('subject','Asunto','text',true),f('outcome','Resultado','select',false,enums.activityOutcome),f('need_summary','Necesidad detectada','textarea'),f('decision_timeline','Horizonte de decisión'),f('budget_signal','Señal de presupuesto'),f('evidence_note','Evidencia / referencia','textarea'),f('notes','Notas','textarea'),f('occurred_at','Fecha y hora','datetime-local',true),f('next_action','Próxima acción'),f('next_action_date','Fecha de seguimiento','datetime-local')]},
 catalog_products:{label:'Catálogo',singular:'producto',filter:'category',options:{Fisica:'Física','Educacion STEM':'Educación STEM',Optica:'Óptica',Quimica:'Química',Robotica:'Robótica'},fields:[f('supplier_name','Proveedor','text',true),f('supplier_sku','SKU proveedor','text',true),f('name','Producto','text',true),f('category','Categoría','text',true),f('currency','Moneda','text',true),catalogPrice,f('price_valid_from','Vigencia desde','date'),f('price_valid_until','Vigencia hasta','date'),f('origin_country','País de origen','text',true),f('tariff_code','Subpartida peruana validada'),f('weight_kg','Peso (kg)','number'),f('volume_m3','Volumen (m³)','number'),f('reference_url','Referencia oficial','url'),f('active','Activo','checkbox'),f('notes','Fuente y condiciones','textarea')]},
 cost_profiles:{label:'Costos de importación',singular:'perfil de costos',filter:'destination_country',options:{Peru:'Perú'},fields:[f('name','Nombre','text',true),f('quote_enabled','Autorizar uso por comerciales','checkbox'),f('target_margin_pct','Margen objetivo (%)','number',true),f('minimum_margin_pct','Margen mínimo (%)','number',true),f('recoverable_igv','IGV importación recuperable','checkbox'),f('supplier_advance_pct','Anticipo proveedor (%)','number',true),f('origin_country','Origen','text',true),f('destination_country','Destino','text',true),f('currency','Moneda','text',true),f('exchange_rate','Tipo de cambio','number',true),f('freight_international','Flete internacional','number'),f('insurance','Seguro','number'),f('ad_valorem_rate','Ad valorem (%)','number'),f('igv_rate','IGV (%)','number'),f('perception_rate','Percepción (%)','number'),f('local_cost_pen','Gastos locales totales S/ (vacío: sumar desglose en moneda del perfil)','number'),f('customs_broker_fee','Agente de aduanas','number'),f('terminal_fee','Terminal','number'),f('storage_fee','Almacenaje','number'),f('inland_transport','Transporte interno','number'),f('installation_fee','Instalación','number'),f('contingency_rate','Contingencia (%)','number'),f('valid_from','Vigencia desde','date'),f('valid_until','Vigencia hasta','date'),f('notes','Notas','textarea')]},
 expenses:{label:'Gastos operativos',singular:'gasto operativo',filter:'category',options:enums.expenseCategory,fields:[f('description','Concepto','text',true),f('expense_date','Fecha del gasto','date',true),f('category','Categoría','select',true,enums.expenseCategory),f('amount','Importe (S/)','number',true),f('currency','Moneda','select',true,{PEN:'Soles (PEN)'}),f('notes','Notas','textarea')]},
 goals:{label:'Metas',singular:'meta',fields:[owner,f('period_start','Inicio del periodo','date',true),f('period_end','Fin del periodo','date',true),f('target_margin','Meta de margen bruto (S/)','number',true),f('target_won_value','Meta de ventas ganadas (S/)','number',true),f('target_expenses','Presupuesto de gastos operativos (S/)','number'),f('notes','Notas','textarea')]},
 supplier_relationships:{label:'Proveedores',singular:'proveedor',filter:'status',options:supplierStatus,fields:[
   f('name','Proveedor','text',true),f('country','País'),f('website','Sitio web','url'),f('contact_name','Contacto principal'),f('contact_email','Correo','email'),f('contact_phone','Teléfono','tel'),
   f('status','Estado','select',true,supplierStatus),f('relationship_level','Nivel de relación','select',true,supplierLevel),f('currency','Moneda'),
   f('payment_terms','Condiciones de pago'),f('lead_time_days','Lead time (días)','number'),f('minimum_order','Pedido mínimo','number'),f('terms_summary','Condiciones negociadas','textarea'),
   owner,f('next_action','Próxima acción'),f('next_action_date','Fecha de seguimiento','datetime-local'),f('notes','Notas','textarea')
 ]},
 strategic_alliances:{label:'Alianzas',singular:'alianza',filter:'status',options:allianceStatus,fields:[
   f('name','Nombre de la alianza','text',true),institution,contact,f('alliance_type','Tipo','select',true,allianceType),f('status','Estado','select',true,allianceStatus),
   f('strategic_objective','Objetivo estratégico','textarea'),f('mutual_value','Valor para ambas partes','textarea'),owner,
   f('start_date','Inicio','date'),f('renewal_date','Renovación / revisión','date'),f('next_action','Próxima acción'),f('next_action_date','Fecha de seguimiento','datetime-local'),f('notes','Notas','textarea')
 ]},
 users:{label:'Usuarios',singular:'usuario',filter:'role',options:enums.role,fields:[f('full_name','Nombre completo','text',true),f('role','Rol','select',true,enums.role)]}
};
let sb, session=null, profile=null, data={}, failures={}, page='leads', pageIndex=0, editTable=null, editId=null, editingVersion=null, mode='login', recovery=false, loadVersion=0, busy=false, resetCooldownUntil=0, resetCooldownTimer=null;
const size=20;
const PUBLIC_APP_URL='https://xicronix-commercial-intelligence.vercel.app/';
const CRM_RELEASE='2026-09-27-v2.47.1';
const CRM_VERSION_LABEL='v2.47.1';

const REMEMBER_EMAIL_KEY='xicronix.crm.remembered-email';
const RECOVERY_KEY='xicronix.crm.password-recovery';
let entryRoute=readEntryRoute();
let historyGuardInstalled=false;
const emptyData=()=>Object.fromEntries([...Object.keys(modules),'scores','document_versions','quote_items','quote_financials'].map(k=>[k,[]]));
const writable=()=>profile && ['ADMIN','MANAGER','SALES'].includes(profile.role);
let workspace=SELLER, workspaceIdentity=null, workspaceEntryChosen=false, loading=false;
let dataSource='live', sourceIdentity=null, demoData=null, demoSeller=DEMO_SELLERS[0].id, demoSaved=true, executiveFilter='', executiveOwner='', sellerQuickFilter='', prospectDashboardFilter='';
let noticeTimer=null;
let analyticsPeriod='year';
let performancePage=null,performanceFilters={},performanceAdjustment=20;
let sellerManagementSearch='';
let caseFilter='pending';
let directionFilter='intervention',directionSearch='',directionData={},directionUnavailable=false;
const directionContext=()=>({data:{...data,...directionData},profile,unavailable:directionUnavailable||dataSource==='demo'});
const directionController=createDirectionController({getContext:directionContext,execute:command=>sb.rpc('crm_case_command',command),onSaved:async({leadId,conflict})=>{await reload();if(!conflict){notice('Decisión registrada. Revisa su seguimiento en el caso.');openLeadDetails(leadId);}},onOpenQuote:(quoteId,revision)=>{closeLeadDetails(false);openQuoteEditor({sb,profile,data,workspace,quoteId,revisionToView:revision,onSaved:reload}).catch(e=>notice(e.message,true));}});
let smartMailState=null;
const smartMailDrafts=new Map();
let deferredInstallPrompt=null;
let criticalPushState='unknown';
let mailWebhookConfig=null;
let smartMailUploadState=null;
let dailyBriefingShownForSession=false;
let liveIntelligenceTimer=null,liveIntelligencePrimed=false,liveIntelligenceLastSync=null;
let liveMailChannel=null,liveMailFallbackTimer=null;
let liveIntelligenceKnownProspects=new Set();
window.addEventListener('online',()=>renderConnectionState());
window.addEventListener('offline',()=>renderConnectionState());
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredInstallPrompt=event;if(page==='now')renderNow();});
window.addEventListener('appinstalled',()=>{deferredInstallPrompt=null;if(page==='now')renderNow();});
if('serviceWorker' in navigator)window.addEventListener('load',async()=>{try{const regs=await navigator.serviceWorker.getRegistrations();await Promise.all(regs.map(reg=>reg.unregister()));const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith('xicronix-')).map(key=>caches.delete(key)));}catch(_error){/* PROD must prefer the current network build; cache cleanup is best-effort. */}});
const currentActor=()=>dataSource==='demo'?demoSeller:session?.user?.id;
const sourceKey=()=>workspaceIdentity+':source-v'+DEMO_VERSION;
const demoKey=()=>workspaceIdentity+':demo-v'+DEMO_VERSION;
function restoreSource(){
 if(sourceIdentity===workspaceIdentity)return;
 sourceIdentity=workspaceIdentity;demoData=null;demoSeller=DEMO_SELLERS[0].id;
 let saved;try{saved=localStorage.getItem(sourceKey());}catch(_error){}
 dataSource=entryRoute?.lead?'live':saved==='demo'?'demo':'live';
}
function loadDemo(){
 if(!demoData){
  try{const saved=JSON.parse(localStorage.getItem(demoKey())||'null');if(saved&&Object.keys(emptyData()).filter(key=>key!=='expenses').every(key=>Array.isArray(saved[key])&&saved[key].every(row=>row&&row.organization_id===profile.organization_id))&&(!saved.expenses||Array.isArray(saved.expenses)&&saved.expenses.every(row=>row&&row.organization_id===profile.organization_id)))demoData=saved;}catch(_error){}
  if(!demoData)demoData=createDemoData(profile.organization_id);
  upgradeDemoData(demoData,profile.organization_id);persistDemo();
 }
 data=scopeWorkspaceData(demoData,profile,currentActor(),workspace);failures={};
}
function persistDemo(){
 demoSaved=true;try{localStorage.setItem(demoKey(),JSON.stringify(demoData));}catch(_error){demoSaved=false;}
}
function demoSavedMessage(){return demoSaved?'Simulación guardada en este navegador; no modifica datos reales.':'Simulación guardada solo en esta sesión: el navegador no permitió conservarla.';}
function clearWorkspaceViews(){
 closeCaseWhatsapp();
 closeQuoteEditor();
 performanceFilters={};performanceAdjustment=20;
 closeLeadDetails(false);
 $('fields').replaceChildren();editTable=null;editId=null;editingVersion=null;
 data=emptyData();failures={};executiveFilter='';executiveOwner='';
 $('dashboard').replaceChildren();$('recordList').replaceChildren();$('sellerSummary').replaceChildren();
}
async function setDataSource(next){
 if(!['live','demo'].includes(next)||!profile||busy||loading)return;
 if($('editor').open||document.querySelector('.xq-dialog[open]')){notice('Guarda o cancela el formulario antes de cambiar de datos.',true);return;}
 if(next===dataSource)return;
 dataSource=next;try{localStorage.setItem(sourceKey(),next);}catch(_error){}
 clearWorkspaceViews();navigate(canViewDashboard()?'dashboard':'leads');await reload();
}
function resetDemo(){
 if(dataSource!=='demo'||busy||loading||$('editor').open)return;
 if(!window.confirm('¿Restablecer los casos simulados? Solo se perderán los cambios de la demostración en este navegador. Los datos reales no se modifican.'))return;
 demoData=createDemoData(profile.organization_id);persistDemo();clearWorkspaceViews();loadDemo();render();notice('Demostración restablecida.');
}
function selectDemoSeller(){
 const next=$('demoSeller').value;
 if(busy||loading||$('editor').open||!isAdminAccount()||dataSource!=='demo'||!DEMO_SELLERS.some(row=>row.id===next)){$('demoSeller').value=demoSeller;return;}
 demoSeller=next;clearWorkspaceViews();loadDemo();navigate('leads');
}
function openExecutiveView(view,owner=''){
 if(!canViewDashboard())return;
 navigate('opportunities');executiveFilter=view;executiveOwner=owner;renderRecords();
}
const isAdminAccount=()=>profile?.role==='ADMIN';
const canViewDashboard=()=>!!profile && effectiveWorkspace(profile,workspace)===ADMIN;
const canManageUsers=canViewDashboard;
const canManageGoals=canViewDashboard;
const canDelete=canViewDashboard;
const accessible=table=>canAccessPage(profile,workspace,table);
const writableFor=table=>canWriteModule(profile,workspace,table);
const fieldsFor=table=>(modules[table]?.fields||[]).filter(field=>(!field.adminOnly||canViewDashboard())&&(table!=='quotes'||canViewDashboard()||!['target_margin_pct','minimum_margin_pct','notes'].includes(field.key)));
const databaseTable=table=>({prospects:'prospect_intelligence_current',users:'profiles',goals:'commercial_goals',expenses:'commercial_expenses',radar:'commercial_radar_dashboard',mail:'commercial_mail_inbox'})[table]||table;
function restoreWorkspace(){
 const identity=workspaceKey(session.user.id,profile.organization_id);
 if(workspaceIdentity!==identity){
  let saved=ADMIN;try{saved=localStorage.getItem(identity)||ADMIN;}catch(_error){}
  workspace=effectiveWorkspace(profile,saved);workspaceIdentity=identity;
 }else workspace=effectiveWorkspace(profile,workspace);
}
function renderWorkspaceControls(){
 const admin=canViewDashboard();
 const dataModePanel=$('sidebarDataMode');if(dataModePanel)dataModePanel.hidden=!isAdminAccount();
 const sidebarLive=$('sidebarLiveBtn'),sidebarDemo=$('sidebarDemoBtn');
 if(sidebarLive&&sidebarDemo){
  sidebarLive.setAttribute('aria-pressed',String(dataSource==='live'));
  sidebarDemo.setAttribute('aria-pressed',String(dataSource==='demo'));
  sidebarLive.classList.toggle('active',dataSource==='live');
  sidebarDemo.classList.toggle('active',dataSource==='demo');
  sidebarLive.disabled=sidebarDemo.disabled=loading||busy;
 }
 $('resetDemoBtn').disabled=loading||busy;
 $('resetDemoBtn').hidden=dataSource!=='demo';
 $('demoSellerField').hidden=dataSource!=='demo'||admin||!isAdminAccount();
 $('demoSeller').innerHTML=DEMO_SELLERS.map(row=>'<option value="'+row.id+'">'+esc(row.full_name)+' (demo)</option>').join('');$('demoSeller').value=demoSeller;
 $('demoSeller').disabled=loading||busy;
 $('workspaceControls').hidden=!profile;
 $('complaintsLink').hidden=!admin||dataSource!=='live';
 $('adminModeBtn').hidden=!isAdminAccount();
 $('adminModeBtn').setAttribute('aria-pressed',String(admin));
 $('sellerModeBtn').setAttribute('aria-pressed',String(!admin));
 const sidebarDirection=$('sidebarDirectionBtn'),sidebarSeller=$('sidebarSellerBtn');
 if(sidebarDirection&&sidebarSeller){
  sidebarDirection.hidden=!isAdminAccount();
  sidebarDirection.setAttribute('aria-pressed',String(admin));
  sidebarSeller.setAttribute('aria-pressed',String(!admin));
  sidebarDirection.classList.toggle('active',admin);
  sidebarSeller.classList.toggle('active',!admin);
  sidebarDirection.disabled=sidebarSeller.disabled=loading||busy;
 }
 $('adminModeBtn').disabled=$('sellerModeBtn').disabled=loading||busy;
 $('workspaceHint').textContent='';$('workspaceHint').hidden=true;
 $('workspaceLabel').textContent=admin?'DIRECCIÓN':'EJECUTIVO COMERCIAL';
 const newBtnLabel=$('newBtn');if(newBtnLabel)newBtnLabel.textContent=admin?'+ Nueva institución':'+ Nuevo prospecto';
 const identity=$('userIdentity');if(identity){const userLabel=profile?.full_name||session?.user?.email||'Usuario';identity.title=userLabel;identity.setAttribute('aria-label','Usuario: '+userLabel);}
 $('appView').dataset.workspace=admin?ADMIN:SELLER;
 const mobileBottom=$('mobileAppBottomNav');
 if(mobileBottom){
  mobileBottom.hidden=!profile||!workspaceEntryChosen;
  const primary=$('mobileNavPrimary'),reports=$('mobileNavReports'),nowBtn=$('mobileNavNow');
  const home=$('mobileNavHome');
  if(home){home.dataset.page='leads';const label=home.querySelector('small');if(label)label.textContent='Mis casos';}
  if(primary){
   primary.dataset.page='tasks';
   const label=primary.querySelector('small');if(label)label.textContent='Tareas';
  }
  if(reports){
   reports.dataset.page='meetings';
   const label=reports.querySelector('small');if(label)label.textContent='Agenda';
  }
  if(nowBtn){
   nowBtn.dataset.page='dashboard';
   const label=nowBtn.querySelector('small');if(label)label.textContent='Rendimiento';
  }
 }
 const labels=admin
  ?{dashboard:'Centro de Dirección',now:'Prioridades y decisiones',users:'Equipo y cumplimiento',goals:'Metas y cumplimiento',opportunities:'Negociaciones y pipeline',quotes:'Cotizaciones',meetings:'Agenda y reuniones',leads:'Mis casos',prospects:'Inteligencia de prospectos',radar:'Radar Comercial',supplier_relationships:'Proveedores',strategic_alliances:'Alianzas estratégicas',catalog_products:'Catálogo',institutions:'Cuentas',contacts:'Contactos estratégicos',mail:'Correo Zoho',documents:'Repositorio comercial',cost_profiles:'Costos y márgenes',expenses:'Gastos'}
  :{dashboard:'Mi Dashboard',now:'Ahora',leads:'Mis casos',tasks:'Mis tareas',meetings:'Mi agenda',mail:'Correo Zoho',opportunities:'Mis oportunidades',quotes:'Mis cotizaciones',contacts:'Mis contactos',documents:'Mi repositorio',catalog_products:'Catálogo'};
 const navButton=(key,index)=>'<button data-page="'+key+'"><span class="nav-index">'+String(index+1).padStart(2,'0')+'</span>'+(labels[key]||modules[key]?.label||'Resumen')+'</button>';
 const navSection=(title,keys,start)=>{const visible=keys.filter(accessible);return visible.length?'<p class="nav-section-label">'+title+'</p>'+visible.map((key,index)=>navButton(key,start+index)).join(''):'';};
 if(admin){
  const command=['leads','dashboard','now','users','goals'];
  const business=['opportunities','quotes','meetings'];
  const intelligence=['prospects','radar'];
  const relations=['supplier_relationships','strategic_alliances','catalog_products','institutions','contacts'];
  const support=['mail','documents','cost_profiles','expenses'];
  const commandVisible=command.filter(accessible);
  let offset=0;
  let html=navSection('DIRECCIÓN Y CONTROL',command,offset);offset+=commandVisible.length;
  html+=navSection('NEGOCIO Y EJECUCIÓN',business,offset);offset+=business.filter(accessible).length;
  html+=navSection('INTELIGENCIA COMERCIAL',intelligence,offset);offset+=intelligence.filter(accessible).length;
  html+=navSection('PROVEEDORES Y ALIANZAS',relations,offset);offset+=relations.filter(accessible).length;
  html+=navSection('SOPORTE',support,offset);
  $('navigation').innerHTML=html;
 }else{
  const day=['leads'];
  const portfolio=['tasks','meetings','opportunities','quotes','dashboard'];
  const support=['mail','documents','contacts','catalog_products'];
  let offset=0;
  let html=navSection('HOY',day,offset);offset+=day.filter(accessible).length;
  html+=navSection('MI TRABAJO',portfolio,offset);offset+=portfolio.filter(accessible).length;
  html+=navSection('HERRAMIENTAS',support,offset);
  $('navigation').innerHTML=html;
 }
}
function renderWorkspaceEntry(){
 const gate=$('workspaceEntry');
 if(!gate||!profile)return;
 workspaceEntryChosen=true;
 gate.hidden=true;
 renderWorkspaceControls();
}
async function chooseWorkspaceEntry(next){
 if(![ADMIN,SELLER].includes(next)||!profile)return;
 workspaceEntryChosen=true;
 $('workspaceEntry').hidden=true;
 if(next===workspace){
  renderWorkspaceControls();renderConnectionState();
  navigate('leads');
  return;
 }
 await setWorkspace(next);
}
async function setWorkspace(next){
 if(![ADMIN,SELLER].includes(next)||!profile||busy||loading)return;
 if(next===ADMIN&&!isAdminAccount()){notice('El modo administrador requiere una cuenta con ese rol.',true);return;}
 if($('editor').open||document.querySelector('.xq-dialog[open]')){notice('Guarda o cancela el formulario antes de cambiar de modo.',true);return;}
 if(next===workspace)return;
 workspace=effectiveWorkspace(profile,next);
 dailyBriefingShownForSession=false;
 try{localStorage.setItem(workspaceIdentity,workspace);}catch(_error){}
 clearWorkspaceViews();
 navigate('leads');
 await reload();
}
const THEME_STORAGE_KEY='xicronix-theme';
const SIDEBAR_STORAGE_KEY='xicronix-sidebar-collapsed';
const authRedirectUrl=()=>PUBLIC_APP_URL;
const nameOf=row=>row.institution_name || row.name || row.title || row.subject || row.description || row.full_name || [row.first_name,row.last_name].filter(Boolean).join(' ');
const relatedName=row=>data.institutions?.find(i=>i.id===row.institution_id)?.name || '';
const relationTable=key=>({institution_id:'institutions',contact_id:'contacts',lead_id:'leads',opportunity_id:'opportunities',owner_user_id:'users',assigned_to:'users',catalog_product_id:'catalog_products',cost_profile_id:'cost_profiles'})[key];
const relationName=(key,row)=>{const table=relationTable(key);return table?nameOf((data[table]||[]).find(item=>item.id===row[key])||{}):'';};
const date=value=>value?new Date(value).toLocaleString('es-PE',{dateStyle:'medium',timeStyle:'short'}):'Sin fecha';
const catalogMoney=value=>'USD '+new Intl.NumberFormat('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(value)||0);
const notice=(message,error=false,timeout=0)=>{
 clearTimeout(noticeTimer);
 $('status').hidden=!message;$('status').textContent=message;$('status').className='notice'+(error?' error':'');
 if(message&&!error&&timeout>0)noticeTimer=setTimeout(()=>{if($('status').textContent===message){$('status').hidden=true;$('status').textContent='';}},timeout);
};
function errorText(error){
 const code=error?.code;
 if(String(error?.message||'').startsWith('CASE_'))return caseError(error);
 if(code==='invalid_credentials')return 'Correo o contraseña incorrectos.';
 if(['otp_expired','invalid_token','bad_jwt'].includes(code))return 'El enlace de recuperación venció o ya fue utilizado. Solicita uno nuevo y ábrelo una sola vez.';
 if(code==='email_not_confirmed')return 'Confirma tu correo antes de ingresar.';
 if(code==='over_email_send_rate_limit'||error?.status===429)return 'Se alcanzó el límite de intentos. Espera unos minutos y vuelve a intentar.';
 if(code==='weak_password')return 'Usa una contraseña única de al menos 12 caracteres.';
 if(code==='same_password')return 'Elige una contraseña diferente a la anterior.';
 if(code==='23505')return 'Ya existe un registro con esos datos.';
 if(code==='42501')return 'Tu cuenta no tiene permiso para esta operación.';
 if(code==='PGRST116')return 'El registro cambió o ya no está disponible. Actualiza e intenta nuevamente.';
 return 'No se pudo completar la operación. Puede ser una interrupción temporal del servicio; actualiza e inténtalo nuevamente.';
}
function setMode(next){
 const previousEmail=$('email').value,previousRemember=$('rememberEmail').checked;
 mode=next; $('authForm').reset();restoreRememberedEmail(previousEmail);$('rememberEmail').checked=previousRemember||$('rememberEmail').checked;resetPasswordVisibility();$('authMsg').textContent='';
 const reset=next==='reset', update=next==='update';
 $('authTitle').textContent={login:'Ingresar',signup:'Crear usuario',reset:'Recuperar acceso',update:'Nueva contraseña'}[next];
 $('authBtn').textContent={login:'Ingresar',signup:'Crear usuario',reset:'Enviar enlace de recuperación',update:'Guardar contraseña'}[next];
 $('authHint').textContent=reset?'Te enviaremos un enlace para cambiar tu contraseña.':update?'Elige una contraseña única de al menos 12 caracteres.':'Accede con tu correo y contraseña.';
 $('authTabs').hidden=reset||update;$('forgotBtn').hidden=next!=='login';$('backLogin').hidden=!(reset||update);
 $('emailField').hidden=false;$('email').required=!update;$('email').readOnly=update;if(update)$('email').value=session?.user.email||previousEmail;
 $('rememberEmailLabel').hidden=update;$('recoveryHelp').hidden=!reset;
 $('passwordField').hidden=reset;$('password').required=!reset;$('password').disabled=reset;$('password').minLength=next==='login'?6:12;$('confirmPassword').minLength=12;
 $('password').autocomplete=next==='login'?'current-password':'new-password';
 $('confirmField').hidden=!update;$('confirmPassword').required=update;
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===next));
}
function togglePassword(button){
 const input=$(button.dataset.passwordToggle);if(!input)return;
 const revealType=button.dataset.revealType||'text';
 const label=button.dataset.secretLabel||'dato';
 const show=input.type==='password';
 input.type=show?revealType:'password';
 button.setAttribute('aria-pressed',String(show));
 button.setAttribute('aria-label',(show?'Ocultar ':'Mostrar ')+label);
 button.querySelectorAll('[data-eye-open]').forEach(node=>node.hidden=show);
 button.querySelectorAll('[data-eye-closed]').forEach(node=>node.hidden=!show);
}
function resetPasswordVisibility(){
 document.querySelectorAll('[data-password-toggle]').forEach(button=>{
  const input=$(button.dataset.passwordToggle);if(!input)return;
  const label=button.dataset.secretLabel||'dato';
  input.type='password';
  button.setAttribute('aria-pressed','false');
  button.setAttribute('aria-label','Mostrar '+label);
  button.querySelectorAll('[data-eye-open]').forEach(node=>node.hidden=false);
  button.querySelectorAll('[data-eye-closed]').forEach(node=>node.hidden=true);
 });
}
function clearSession(){
 closeCaseWhatsapp();
 smartMailState=null;smartMailUploadState=null;smartMailDrafts.clear();caseFilter='pending';sellerManagementSearch='';
 if($('smartMailDialog')?.open)$('smartMailDialog').close();
 closeQuoteEditor();
 aiSelected=null;aiAssistant?.reset();closeAiAssistant();
 performancePage=null;performanceFilters={};performanceAdjustment=20;
 dailyBriefingShownForSession=false;
 stopLiveIntelligence();
 stopLiveMailRealtime();
 closeLeadDetails(false);
 loadVersion++;session=null;profile=null;data=emptyData();failures={};mailWebhookConfig=null;page='leads';pageIndex=0;workspace=SELLER;workspaceIdentity=null;workspaceEntryChosen=false;loading=false;dataSource='live';sourceIdentity=null;demoData=null;executiveFilter='';executiveOwner='';editTable=null;editId=null;editingVersion=null;
 $('fields').replaceChildren();$('sellerSummary').replaceChildren();$('navigation').replaceChildren();$('workspaceControls').hidden=true;
 if($('editor').open)$('editor').close();$('appView').hidden=true;$('authView').hidden=false;$('dashboard').replaceChildren();$('recordList').replaceChildren();
}
function rowQuery(table,org){
 let query=sb.from(databaseTable(table)).select('*').eq('organization_id',org);
 if(!canViewDashboard()&&['leads','opportunities','tasks','meetings'].includes(table)){
  const ownerColumn=table==='tasks'?'assigned_to':'owner_user_id';
  query=query.or(ownerColumn+'.eq.'+session.user.id+',and('+ownerColumn+'.is.null,created_by.eq.'+session.user.id+')');
 }
 return query;
}
async function allRows(table,org){
 if(table==='crm_case_approval_rules'){const r=await rowQuery(table,org);if(r.error)throw r.error;return r.data||[];}
 if(!canViewDashboard()&&['catalog_products','cost_profiles','quotes'].includes(table)){const r=await sb.rpc('xicronix_sales_data');if(r.error)throw r.error;return r.data[table]||[];}
 const rows=[];const orderColumn=table==='crm_case_direction'?'updated_at':table==='scores'?'calculated_at':table==='prospects'?'snapshot_at':'created_at';for(let offset=0;;offset+=500){
 const {data:batch,error}=await rowQuery(table,org).order(orderColumn,{ascending:false}).order(table==='crm_case_direction'?'lead_id':'id').range(offset,offset+499);
 if(error)throw error;rows.push(...batch);if(batch.length<500)return rows;
 }
}
// Operational evidence gate; original Radar/XPPS/XWIN scores remain unchanged.
const PROSPECT_EVIDENCE_MAX_AGE_MS=30*86400000;
const radarOpenEvidence=row=>!['RESOLVED','DISCARDED'].includes(row.workflow_status)&&row.classification!=='DISCARD'&&row.signal_type!=='SYSTEM_TEST';
const recentCommercialEvidence=(timestamp,now=Date.now())=>{
 const at=Date.parse(timestamp);
 return Number.isFinite(at)&&at<=now&&now-at<=PROSPECT_EVIDENCE_MAX_AGE_MS;
};
const revalidateProspectNote='Revalidar evidencia comercial y canal institucional antes de promover o contactar.';
function intelligenceFreshness(){
 const now=Date.now();
 const latest=(rows,field)=>Math.max(0,...(rows||[]).map(row=>Date.parse(row?.[field])).filter(at=>Number.isFinite(at)&&at<=now));
 const snapshotLatest=latest(data.prospects,'source_fresh_at');
 const radarLatest=latest((data.radar||[]).filter(radarOpenEvidence),'last_verified_at');
 const snapshotAge=snapshotLatest?now-snapshotLatest:Infinity,radarAge=radarLatest?now-radarLatest:Infinity;
 return {
  snapshotLatest,radarLatest,snapshotAge,radarAge,
  snapshotFresh:snapshotAge<=24*3600000,
  radarFresh:radarAge<=6*3600000
 };
}
function liveProspectRows(){
 const now=Date.now();
 const snapshot=(data.prospects||[]).map(row=>{
   const copy={...row,source_kind:'SNAPSHOT'};
   if(copy.operating_bucket==='ACTION_NOW'&&!recentCommercialEvidence(copy.source_fresh_at,now)){
     copy.operating_bucket='REVALIDATE';
     copy.next_action=revalidateProspectNote;
   }
   return copy;
 });
 const byName=new Map(snapshot.map(row=>[normalize(row.name||''),row]).filter(([key])=>key));
 for(const signal of (data.radar||[])){
  if(!radarOpenEvidence(signal)||signal.lead_id)continue;
  if(!signal.actionable&&!['CRITICAL','HIGH','POTENTIAL'].includes(signal.classification))continue;
  const fresh=recentCommercialEvidence(signal.last_verified_at,now);
  const actionable=signal.actionable===true&&fresh;
  const staleAction=signal.actionable===true&&!fresh;
  const next=staleAction?revalidateProspectNote:signal.next_action;
  const key=normalize(signal.institution_name||'');
  const existing=key?byName.get(key):null;
  if(existing){
    existing.source_kind='SNAPSHOT+RADAR';
    existing.radar_signal_id=signal.id;
    existing.radar_score=Number(signal.weighted_score)||0;
    existing.radar_verified_at=signal.last_verified_at||null;
    existing.radar_actionable=actionable;
    existing.radar_evidence_score=signal.evidence_score;
    existing.radar_fit_score=signal.fit_score;
    existing.radar_budget_score=signal.budget_score;
    if(actionable){existing.operating_bucket='ACTION_NOW';if(next)existing.next_action=next;}
    else if(existing.operating_bucket!=='ACTION_NOW'){
      if(staleAction){existing.operating_bucket='REVALIDATE';existing.next_action=next;}
      else if(fresh&&next&&existing.operating_bucket!=='REVALIDATE')existing.next_action=next;
    }
    continue;
  }
  const mapped={
    id:'radar:'+signal.id,
    organization_id:signal.organization_id,
    name:signal.institution_name,
    city:signal.city,
    district:signal.city,
    department:signal.region,
    operating_bucket:actionable?'ACTION_NOW':staleAction?'REVALIDATE':['CRITICAL','HIGH'].includes(signal.classification)?'RESEARCH_FIRST':'MONITOR',
    operating_recommendation:next||signal.signal_summary||'Revisar evidencia Radar.',
    next_action:next,
    source_kind:'RADAR_LIVE',
    radar_signal_id:signal.id,
    radar_score:Number(signal.weighted_score)||0,
    radar_verified_at:signal.last_verified_at||null,
    radar_actionable:actionable,
    radar_evidence_score:signal.evidence_score,
    radar_fit_score:signal.fit_score,
    radar_budget_score:signal.budget_score,
    procurement_model:null,
    network_campus_count:1,
    network_department_count:1
  };
  snapshot.push(mapped);if(key)byName.set(key,mapped);
 }
 return snapshot;
}
const isCommercialTask=row=>!String(row?.automation_key||'').startsWith('cx:readiness:');
const commercialDataView=()=>({...data,tasks:(data.tasks||[]).filter(isCommercialTask),prospects:liveProspectRows()});
const canManageRadar=()=>accessible('radar')&&['ADMIN','MANAGER','SALES'].includes(profile?.role);
let radarActionContext=null;
function openRadarLifecycle(id,target=null){
 if(busy||loading||!accessible('radar')||(target&&!canManageRadar()))return;
 const row=(data.radar||[]).find(r=>r.id===id);if(!row)return;
 radarActionContext={id,target,source:dataSource,user:session?.user?.id,org:profile?.organization_id,status:row.workflow_status||'DETECTED',updated:row.updated_at||null};
 $('radarStateTitle').textContent=target?({IN_REVIEW:'Revisar señal',RESOLVED:'Resolver señal',DISCARDED:'Descartar señal'}[target]):'Historial de la señal';
 $('radarStateName').textContent=row.institution_name||row.signal_summary||'Señal Radar';
 $('radarStateReason').value='';$('radarStateReason').required=['RESOLVED','DISCARDED'].includes(target);$('radarStateReasonField').hidden=!target;
 $('radarStateSave').hidden=!target;$('radarStateSave').disabled=false;$('radarStateMessage').textContent=target==='IN_REVIEW'?'La señal permanecerá abierta hasta que se resuelva o descarte explícitamente.':'';
 $('radarStateHistory').textContent='Cargando historial…';$('radarStateDialog').showModal();
 const context=radarActionContext;
 const history=dataSource==='demo'?Promise.resolve({data:row.lifecycle_history||[]}):sb.from('commercial_radar_evidence').select('excerpt,observed_at').eq('signal_id',id).eq('organization_id',profile.organization_id).eq('evidence_type','WORKFLOW_TRANSITION').order('observed_at',{ascending:false}).limit(50);
 Promise.resolve(history).then(({data:rows,error})=>{
  if(radarActionContext!==context)return;
  if(error){$('radarStateHistory').textContent='No se pudo cargar el historial.';return;}
  const events=(rows||[]).map(r=>{try{return r.excerpt?JSON.parse(r.excerpt):r;}catch{return null;}}).filter(Boolean);
  $('radarStateHistory').innerHTML=events.length?events.map(e=>'<p><strong>'+esc(radarStateLabels[e.to]||e.to)+'</strong> · '+esc(e.at||'')+'<br><small>Usuario: '+esc(e.actor_id||'No registrado')+'</small>'+(e.reason?'<br>'+esc(e.reason):'')+'</p>').join(''):'Sin transiciones registradas.';
 }).catch(()=>{if(radarActionContext===context)$('radarStateHistory').textContent='No se pudo cargar el historial.';});
}
async function saveRadarLifecycle(event){
 event.preventDefault();const c=radarActionContext;
 if(!c?.target||busy||loading||!canManageRadar()||c.source!==dataSource||c.user!==session?.user?.id||c.org!==profile?.organization_id)return;
 const row=(data.radar||[]).find(r=>r.id===c.id);if(!row)return;
 const reason=$('radarStateReason').value;
 try{radarTransition(row,c.target,reason,currentActor(),new Date().toISOString());}catch(error){$('radarStateMessage').textContent=error.message==='REASON_REQUIRED'?'Escribe el motivo o resultado de la atención.':'La transición ya no está disponible. Actualiza la señal.';return;}
 busy=true;$('radarStateSave').disabled=true;
 try{
  if(dataSource==='demo'){
   const source=demoData.radar.find(r=>r.id===c.id);
   if((source.workflow_status||'DETECTED')!==c.status||(source.updated_at||null)!==c.updated)throw Error('STALE_RADAR_SIGNAL');
   const entry=radarTransition(source,c.target,reason,currentActor(),new Date().toISOString());
   source.workflow_status=c.target;source.updated_at=entry.at;source.lifecycle_history=[entry,...(source.lifecycle_history||[])];if(['RESOLVED','DISCARDED'].includes(c.target))source.actionable=false;
   if(['RESOLVED','DISCARDED'].includes(c.target))for(const task of demoData.tasks||[]){if(task.automation_key==='crm:radar:'+c.id&&!['COMPLETED','CANCELLED'].includes(task.status)){task.status=c.target==='RESOLVED'?'COMPLETED':'CANCELLED';task.updated_at=entry.at;}}
   persistDemo();loadDemo();
  }else{
   const {data:result,error}=await sb.rpc('crm_transition_radar_signal',{p_signal_id:c.id,p_status:c.target,p_expected_status:c.status,p_expected_updated_at:c.updated,p_reason:reason.trim()||null});
   if(error)throw error;if(!result||result.workflow_status!==c.target)throw Error('TRANSITION_NOT_CONFIRMED');
   if(c.source!==dataSource||c.user!==session?.user?.id||c.org!==profile?.organization_id)return;
   Object.assign(row,{workflow_status:result.workflow_status,updated_at:result.updated_at});if(['RESOLVED','DISCARDED'].includes(c.target)){row.actionable=false;for(const task of data.tasks||[]){if(task.automation_key==='crm:radar:'+c.id&&!['COMPLETED','CANCELLED'].includes(task.status)){task.status=c.target==='RESOLVED'?'COMPLETED':'CANCELLED';task.updated_at=result.updated_at;}}}
  }
  $('radarStateDialog').close();radarActionContext=null;busy=false;render();notice('Estado de Radar actualizado: '+radarStateLabels[c.target]+'.');
 }catch(error){const msg=String(error.message||'');$('radarStateMessage').textContent=msg.includes('STALE_RADAR_SIGNAL')?'La señal cambió en otra sesión. Cierra este diálogo y actualiza los datos antes de reintentar.':errorText(error);}
 finally{busy=false;$('radarStateSave').disabled=false;}
}
async function promoteRadarSignal(signalId){
 if(!signalId||busy||loading||dataSource!=='live')return;
 const signal=(data.radar||[]).find(row=>row.id===signalId);
 if(!signal)return;
 if(signal.lead_id){openLeadDetails(signal.lead_id);return;}
 if(!signal.actionable||!radarOpenEvidence(signal)){notice('Esta señal todavía no está marcada como accionable o está cerrada.',true);return;}
 if(!recentCommercialEvidence(signal.last_verified_at)){notice(revalidateProspectNote,true);return;}
 busy=true;render();notice('Promoviendo señal al CRM…');
 try{
  const {data:result,error}=await sb.rpc('crm_promote_radar_signal',{p_signal_id:signalId});
  if(error)throw error;
  busy=false;await reload();
  const promoted=Array.isArray(result)?result[0]:result;
  notice('Prospecto promovido al CRM con trazabilidad Radar.',false,5000);
  if(promoted?.lead_id)openLeadDetails(promoted.lead_id);
 }catch(error){notice(errorText(error),true);}
 finally{busy=false;render();}
}

function connectionState(){
 if(!session||!profile||dataSource!=='live'||navigator.onLine===false)return {state:'offline',label:'Desconectado'};
 if(!liveIntelligenceLastSync)return {state:'connecting',label:'Conectando'};
 return {state:'online',label:'Conectado'};
}
function renderConnectionState(){
 const status=connectionState();
 const sync=liveIntelligenceLastSync?new Date(liveIntelligenceLastSync).toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit'}):'pendiente';
 const fresh=intelligenceFreshness();
 const snap=fresh.snapshotLatest?new Date(fresh.snapshotLatest).toLocaleString('es-PE',{dateStyle:'short',timeStyle:'short'}):'sin snapshot';
 const radar=fresh.radarLatest?new Date(fresh.radarLatest).toLocaleString('es-PE',{dateStyle:'short',timeStyle:'short'}):'sin Radar';
 const freshnessLabel=fresh.snapshotFresh&&fresh.radarFresh?'Inteligencia vigente':fresh.radarFresh?'Inteligencia parcial':'Inteligencia desactualizada';
 const title=status.label+' · '+freshnessLabel+' · consulta '+sync+' · Prospect Intelligence '+snap+' · Radar '+radar;
 const presence=$('userPresence'),label=$('connectionLabel');
 if(presence&&label){presence.dataset.state=status.state;label.textContent=status.label;presence.title=title;}
 const mobile=$('mobileConnectionPresence'),mobileLabel=$('mobileConnectionLabel');
 if(mobile&&mobileLabel){mobile.dataset.state=status.state;mobileLabel.textContent=status.label;mobile.title=title;}
 const headerRole=$('headerAccountRole');if(headerRole)headerRole.textContent=enums.role[profile?.role]||profile?.role||'Cuenta';
}


let activityFlashIds=new Set(),xicronixAudioCtx=null;
function playXicronixChime(){
 try{
  const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;
  const ctx=xicronixAudioCtx||(xicronixAudioCtx=new AudioCtx());
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  const now=ctx.currentTime;
  [[659.25,0,.34],[783.99,.28,.38],[987.77,.58,.52]].forEach(([freq,delay,duration],i)=>{
   const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=i===2?'triangle':'sine';osc.frequency.value=freq;
   gain.gain.setValueAtTime(.0001,now+delay);gain.gain.exponentialRampToValueAtTime(i===2?.085:.06,now+delay+.025);gain.gain.setValueAtTime(i===2?.065:.045,now+delay+duration*.52);gain.gain.exponentialRampToValueAtTime(.0001,now+delay+duration);
   osc.connect(gain);gain.connect(ctx.destination);osc.start(now+delay);osc.stop(now+delay+duration+.03);
  });
 }catch(_error){}
}
function flagNewActivity(rows){
 rows.forEach(row=>activityFlashIds.add(String(row.id)));
 if(rows.length)playXicronixChime();
 setTimeout(()=>{rows.forEach(row=>activityFlashIds.delete(String(row.id)));renderActivityRail();},6500);
}
function showAppUpdate(worker){const b=$('appUpdateBtn');if(!b)return;b.hidden=false;b.onclick=()=>{b.disabled=true;b.textContent='Actualizando aplicación…';worker?.postMessage({type:'SKIP_WAITING'});setTimeout(()=>location.reload(),900);};}
function installVersionWatcher(){
 if(!('serviceWorker' in navigator))return;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(sessionStorage.getItem('xicronix-sw-reloading')==='1')return;sessionStorage.setItem('xicronix-sw-reloading','1');location.reload();});
 navigator.serviceWorker.ready.then(reg=>{
   const activate=worker=>{if(worker)worker.postMessage({type:'SKIP_WAITING'});};
   if(reg.waiting)showAppUpdate(reg.waiting);
   reg.addEventListener('updatefound',()=>{const worker=reg.installing;if(!worker)return;worker.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)showAppUpdate(worker);});});
   setInterval(()=>reg.update().catch(()=>{}),60000);
 }).catch(()=>{});
}
function activityDayKey(value){
 const d=value?new Date(value):new Date();if(!Number.isFinite(d.getTime()))return '';
 return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
}
function renderActivityRail(){
 const rail=$('activityRail'),content=$('activityRailContent'),count=$('activityRailPending'),picker=$('activityDate');
 if(!rail||!content||!profile||dataSource!=='live'||!accessible('mail')){if(rail)rail.hidden=true;return;}
 rail.hidden=false;
 const rows=(data.mail||[]).slice().sort((a,b)=>Date.parse(b.received_at||b.created_at)-Date.parse(a.received_at||a.created_at));
 const pending=rows.filter(row=>row.status==='NEW');
 if(count){count.textContent=String(pending.length);count.hidden=!pending.length;}
 const selected=picker?.value||activityDayKey(new Date());
 if(picker&&!picker.value)picker.value=selected;
 const history=rows.filter(row=>row.status!=='NEW'&&activityDayKey(row.received_at||row.created_at)===selected);
 const card=(row,isPending)=>{
   const stamp=new Date(row.received_at||row.created_at);
   const time=Number.isFinite(stamp.getTime())?stamp.toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit'}):'';
   const unseen=isPending&&!row.seen_at;
   const cls=(isPending?'pending':row.status==='REVIEWED'?'progress':'done')+(unseen?' unseen-alert':'');
   const sender=row.sender_name||row.from_address||'Remitente';
   const actions=isPending?'<div class="activity-card-actions">'+(row.lead_id?'<button type="button" class="primary" data-mail-lead="'+esc(row.lead_id)+'" data-mail-inbox="'+esc(row.id)+'">Ver y responder</button>':'')+(unseen?'<button type="button" class="mail-seen-btn" data-mail-seen="'+esc(row.id)+'" title="Marcar como visto">👁 Visto</button>':'<small class="mail-seen-mark">👁 Visto</small>')+'<button type="button" data-mail-reviewed="'+esc(row.id)+'">En atención</button></div>':'';
   return '<article class="activity-card '+cls+'"><header><h3>'+esc(sender)+'</h3><time>'+esc(time)+'</time></header><small>'+esc(row.subject||'(Sin asunto)')+'</small><p>'+esc(row.summary||'Nuevo correo recibido. Abre el expediente para revisar el mensaje y preparar la respuesta.')+'</p>'+actions+'</article>';
 };
 content.innerHTML=(pending.length?'<div class="activity-section-label">PENDIENTES · NO DESAPARECEN POR FECHA</div>'+pending.map(row=>card(row,true)).join(''):'')+
   '<div class="activity-section-label">HISTORIAL · '+esc(selected)+'</div>'+
   (history.length?history.map(row=>card(row,false)).join(''):'<div class="activity-empty">Sin actividad atendida para esta fecha.</div>');
}
function stopLiveMailRealtime(){
 if(liveMailFallbackTimer){clearInterval(liveMailFallbackTimer);liveMailFallbackTimer=null;}
 if(liveMailChannel&&sb){try{sb.removeChannel(liveMailChannel);}catch(_error){}liveMailChannel=null;}
}
async function refreshLiveMail(announce=false){
 if(!session||!profile||dataSource!=='live'||busy||loading||recovery||document.hidden||$('editor')?.open||!accessible('mail'))return;
 const org=profile.organization_id,userId=session.user.id;
 try{
   const incoming=await allRows('mail',org);
   if(userId!==session?.user?.id||org!==profile?.organization_id||dataSource!=='live')return;
   const previousNew=new Set((data.mail||[]).filter(row=>row.status==='NEW').map(row=>String(row.id)));
   data.mail=incoming;
   failures.mail=false;
   const newlyArrived=incoming.filter(row=>row.status==='NEW'&&!previousNew.has(String(row.id)));
   if(['dashboard','leads','mail'].includes(page))render();
   renderActivityRail();
   if(announce&&newlyArrived.length){
     flagNewActivity(newlyArrived);
     const first=newlyArrived[0];
     notice('Nuevo correo recibido'+(first.sender_name?' de '+first.sender_name:'')+'. Requiere atención.',false,12000);
   }
 }catch(_error){failures.mail=true;}
}
function startLiveMailRealtime(){
 stopLiveMailRealtime();
 if(!session||!profile||dataSource!=='live'||!accessible('mail')||!sb)return;
 const org=profile.organization_id;
 try{
   liveMailChannel=sb.channel('commercial-mail-'+org)
     .on('postgres_changes',{event:'*',schema:'public',table:'commercial_mail_inbox',filter:'organization_id=eq.'+org},async payload=>{
       if(!session||!profile||profile.organization_id!==org)return;
       const isIncoming=payload.eventType==='INSERT'&&payload.new?.status==='NEW';
       await refreshLiveMail(isIncoming);
     })
     .subscribe();
 }catch(_error){liveMailChannel=null;}
 liveMailFallbackTimer=setInterval(()=>refreshLiveMail(false),15000);
}

function primeLiveIntelligence(){
 if(dataSource!=='live'||!profile)return;
 liveIntelligenceKnownProspects=new Set((data.prospects||[]).map(row=>String(row.id)));
 liveIntelligencePrimed=true;liveIntelligenceLastSync=Date.now();renderConnectionState();
}
function stopLiveIntelligence(){
 if(liveIntelligenceTimer){clearInterval(liveIntelligenceTimer);liveIntelligenceTimer=null;}
}
function startLiveIntelligence(){
 stopLiveIntelligence();
 if(!session||!profile||dataSource!=='live')return;
 liveIntelligenceTimer=setInterval(()=>refreshLiveIntelligence(true),45000);
}
async function refreshLiveIntelligence(announce=false){
 if(!session||!profile||dataSource!=='live'||busy||loading||recovery||document.hidden||$('editor')?.open)return;
 const userId=session.user.id,org=profile.organization_id;
 try{
  const refreshPriority=page==='dashboard'&&canViewDashboard()&&!performancePage;
  const [prospectsResult,radarResult,mailResult,...priorityResults]=await Promise.allSettled([allRows('prospects',org),allRows('radar',org),accessible('mail')?allRows('mail',org):Promise.resolve([]),...(refreshPriority?['opportunities','tasks','leads'].map(key=>allRows(key,org)):[])]);
  if(userId!==session?.user?.id||org!==profile?.organization_id||dataSource!=='live')return;
  let newRows=[];
  if(prospectsResult.status==='fulfilled'){
    const incoming=realOnly({prospects:prospectsResult.value}).prospects||prospectsResult.value;
    if(liveIntelligencePrimed)newRows=incoming.filter(row=>!liveIntelligenceKnownProspects.has(String(row.id)));
    data.prospects=incoming;
    liveIntelligenceKnownProspects=new Set(incoming.map(row=>String(row.id)));
    failures.prospects=false;
  }
  if(radarResult.status==='fulfilled'){
    data.radar=realOnly({radar:radarResult.value}).radar||radarResult.value;
    failures.radar=false;
  }
  if(mailResult.status==='fulfilled'&&accessible('mail')){
    data.mail=mailResult.value||[];
    failures.mail=false;
  }
  if(radarResult.status==='rejected')failures.radar=true;
  if(refreshPriority)for(const [index,key] of ['opportunities','tasks','leads'].entries()){const result=priorityResults[index];failures[key]=result.status!=='fulfilled';if(result.status==='fulfilled')data[key]=realOnly({[key]:result.value})[key]||[];}
  liveIntelligencePrimed=true;liveIntelligenceLastSync=Date.now();renderConnectionState();
  if(['dashboard','prospects','radar','now'].includes(page))render();
  renderActivityRail();
  if(announce&&newRows.length){
    const actionNow=newRows.filter(row=>row.operating_bucket==='ACTION_NOW').length;
    const first=newRows[0]?.name||'nuevo candidato';
    notice(newRows.length+' nuevo'+(newRows.length===1?'':'s')+' prospecto'+(newRows.length===1?'':'s')+' potencial'+(newRows.length===1?'':'es')+' detectado'+(newRows.length===1?'':'s')+(actionNow?' · '+actionNow+' listo'+(actionNow===1?'':'s')+' para acción':'')+' · '+first, false, 12000);
  }
 }catch(_error){failures.prospects=true;renderConnectionState();}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshLiveIntelligence(false);refreshLiveMail(false);}});

async function reload(){
 if(!session||recovery||busy)return;
 const version=++loadVersion;const userId=session.user.id;loading=true;renderWorkspaceControls();
 $('refreshBtn').disabled=true;$('refreshBtn').classList.add('is-refreshing');$('newBtn').disabled=true;notice('');
 try{
 const result=await sb.from('profiles').select('id,organization_id,full_name,role').eq('id',userId).maybeSingle();
 if(version!==loadVersion)return;
 if(result.error)throw result.error;
 profile=result.data;
 if(!profile?.organization_id){profile=null;data=emptyData();failures=Object.fromEntries(Object.keys(modules).map(k=>[k,true]));$('authView').hidden=true;$('appView').hidden=false;render();notice('Tu cuenta está autenticada, pero aún no está vinculada a Xicronix. Un administrador debe asignarte una organización y un rol.',true);return;}
 $('authView').hidden=true;$('appView').hidden=false;
 restoreWorkspace();restoreSource();
 $('userRole').textContent='Cuenta: '+(enums.role[profile.role]||'Sin rol');$('welcome').textContent=profile.full_name||session.user.email;
 if(dataSource==='demo'){loadDemo();notice('');render();return;}
 const tables=[...Object.keys(modules).filter(accessible),'scores',...(accessible('documents')?['document_versions']:[]),'commercial_mail_outbox'];
 const results=await Promise.allSettled(tables.map(k=>allRows(k,profile.organization_id)));
 if(version!==loadVersion)return;
 data=emptyData();failures={};tables.forEach((k,i)=>{if(results[i].status==='fulfilled')data[k]=results[i].value;else failures[k]=true;});
 data=scopeWorkspaceData(realOnly(data),profile,userId,workspace);
 directionData={};directionUnavailable=false;
 if(canViewDashboard()){
  const keys=['crm_case_direction','crm_case_requests','crm_case_decisions','crm_case_approval_rules'];
  const directionResults=await Promise.allSettled(keys.map(key=>allRows(key,profile.organization_id)));
  if(version!==loadVersion)return;
  keys.forEach((key,i)=>{if(directionResults[i].status==='fulfilled')directionData[key]=directionResults[i].value;else directionUnavailable=true;});
 }
 if(accessible('quotes')&&canViewDashboard()){
   const quoteIds=(data.quotes||[]).map(row=>row.id);
   if(quoteIds.length){
     const [items,financials]=await Promise.all([sb.from('quote_items').select('*').in('quote_id',quoteIds),sb.from('quote_financials').select('*').in('quote_id',quoteIds)]);
     if(!items.error)data.quote_items=items.data||[];else failures.quote_items=true;
     if(!financials.error)data.quote_financials=financials.data||[];else failures.quote_financials=true;
   }
 }
 if(canViewDashboard()){
   const territorial=await sb.from('territorial_intelligence_snapshot').select('*').eq('organization_id',profile.organization_id).order('level').order('physical_accounts',{ascending:false});
   if(!territorial.error){
     data.territorial=territorial.data||[];
     data.territorialMacro=data.territorial.filter(row=>row.level==='MACROZONE');
     data.territorialDepartment=data.territorial.filter(row=>row.level==='DEPARTMENT');
     data.territorialLima=data.territorial.filter(row=>row.level==='LIMA_DISTRICT');
   } else failures.territorial=true;
 }
 if(canViewDashboard()){
   const cfg=await sb.from('commercial_mail_webhook_config').select('organization_id,setup_token,status,limited_data,last_webhook_at,last_error').eq('organization_id',profile.organization_id).maybeSingle();
   mailWebhookConfig=cfg.error?null:cfg.data;
 }else mailWebhookConfig=null;
 primeLiveIntelligence();startLiveIntelligence();startLiveMailRealtime();
 render();const bad=Object.keys(failures);notice(bad.length?'No se pudo cargar: '+bad.map(k=>modules[k]?.label||k).join(', ')+'. Pulsa Actualizar para reintentar.':'',!!bad.length);
 }catch(error){if(version===loadVersion){profile=null;data=emptyData();failures=Object.fromEntries(Object.keys(modules).map(k=>[k,true]));render();notice(errorText(error),true);}}
 finally{if(version===loadVersion){loading=false;$('refreshBtn').disabled=false;$('refreshBtn').classList.remove('is-refreshing');render();applyEntryRoute();renderWorkspaceEntry();hideAppSplash();}}
}
function applyTheme(theme,persist=false){
 const night=theme==='night';document.documentElement.dataset.theme=night?'night':'day';
 const button=$('themeToggle');if(button){button.textContent=night?'☀️':'🌙';button.setAttribute('aria-pressed',String(night));button.setAttribute('aria-label',night?'Cambiar a modo diurno':'Cambiar a modo nocturno');button.title=night?'Cambiar a modo diurno':'Cambiar a modo nocturno';}
 if(persist){try{localStorage.setItem(THEME_STORAGE_KEY,night?'night':'day');}catch(_error){}}
}
function initTheme(){let stored='';try{stored=localStorage.getItem(THEME_STORAGE_KEY)||'';}catch(_error){}applyTheme(stored==='night'?'night':'day');}
function mobileNavMode(){return window.matchMedia('(max-width:700px)').matches;}
function syncMobileHeaderMenu(){
 const toggle=$('sidebarToggle'),heading=$('pageTitle')?.closest('.page-heading'),app=$('appView');
 if(toggle&&heading&&app){
  if(mobileNavMode()){
   if(toggle.parentElement!==app)app.insertBefore(toggle,app.querySelector('.main'));
  }else if(toggle.parentElement!==heading)heading.insertBefore(toggle,$('pageTitle'));
 }

 const controls=$('workspaceControls'),top=$('pageTitle')?.closest('.top'),marker=$('workspaceControlsMarker');
 if(!controls||!top)return;
 if(controls.parentElement!==top){
  if(marker?.parentElement===top)top.insertBefore(controls,marker.nextSibling);
  else top.appendChild(controls);
 }
}
function applySidebar(collapsed,persist=false){
 const app=$('appView'),button=$('sidebarToggle');if(!app||!button)return;
 app.classList.toggle('sidebar-collapsed',collapsed);
 if(mobileNavMode()){
  button.textContent='☰';
  button.setAttribute('aria-label',collapsed?'Abrir menú':'Cerrar menú');
  button.title=collapsed?'Abrir menú':'Cerrar menú';
 }else{
  button.textContent=collapsed?'›':'‹';
  button.setAttribute('aria-label',collapsed?'Mostrar navegación':'Ocultar navegación');
  button.title=collapsed?'Mostrar navegación':'Ocultar navegación';
 }
 button.setAttribute('aria-expanded',String(!collapsed));
 if(persist){try{localStorage.setItem(SIDEBAR_STORAGE_KEY,collapsed?'1':'0');}catch(_error){}}
}
function initSidebar(){
 let stored='';try{stored=localStorage.getItem(SIDEBAR_STORAGE_KEY)||'';}catch(_error){}
 syncMobileHeaderMenu();
 applySidebar(mobileNavMode()?true:stored==='1');
 window.addEventListener('resize',()=>{syncMobileHeaderMenu();applySidebar(mobileNavMode()||$('appView').classList.contains('sidebar-collapsed'));});
}
function navigate(next,{historyMode='push'}={}){
 if(busy||$('editor').open)return;
 if(!accessible(next))next='leads';
 const changed=page!==next;
 if(changed)aiSelected=null;
 page=next;pageIndex=0;executiveFilter='';executiveOwner='';sellerQuickFilter='';if(next!=='leads')sellerManagementSearch='';$('search').value='';
 rememberPage(null,changed?historyMode:'replace');
 const config=modules[page];$('filter').dataset.page=page;
 $('filter').innerHTML='<option value="">Todos los estados / tipos</option>'+Object.entries(config?.options||{}).map(([key,value])=>'<option value="'+key+'">'+value+'</option>').join('');
 if(mobileNavMode())applySidebar(true);
 render();
}
function badge(value,table){return `<span class="badge ${['WON','COMPLETED'].includes(value)?'success':['OVERDUE','CRITICAL'].includes(value)?'warn':''}">${esc(modules[table]?.options?.[value]||enums.priority[value]||value||'—')}</span>`;}
function attentionRows(){
 return scopedRows('leads').filter(row=>row.source==='WEBSITE'&&!['DISQUALIFIED','CONVERTED'].includes(row.status)&&!row.first_human_response_at).sort((a,b)=>{
  const ad=Date.parse(a.attention_due_at||a.next_action_date||a.created_at),bd=Date.parse(b.attention_due_at||b.next_action_date||b.created_at);
  return ad-bd;
 });
}
function waitLabel(row){
 const start=Date.parse(row.created_at),now=Date.now();if(!Number.isFinite(start))return 'Tiempo no disponible';
 const mins=Math.max(0,Math.floor((now-start)/60000));
 if(mins<60)return mins+' min esperando';
 const hours=Math.floor(mins/60),rem=mins%60;if(hours<24)return hours+' h '+rem+' min esperando';
 const days=Math.floor(hours/24);return days+' d '+(hours%24)+' h esperando';
}
function renderAttentionButton(){
 const rows=attentionRows();const button=$('attentionBtn'),count=$('attentionCount');if(!button||!count)return;
 count.textContent=String(rows.length);button.classList.toggle('has-alerts',rows.length>0);
 button.setAttribute('aria-label',rows.length?rows.length+' solicitudes requieren atención':'Sin solicitudes pendientes de primera respuesta');
}
function localDayKey(value=new Date()){
 const d=new Date(value);if(!Number.isFinite(d.getTime()))return '';
 return d.toLocaleDateString('en-CA');
}
function buildDailyBriefingActions(){
 const now=new Date(),today=localDayKey(now),rows=[],admin=canViewDashboard();
 const leads=scopedRows('leads').filter(row=>!['DISQUALIFIED','CONVERTED'].includes(row.status));
 const leadMap=new Map(leads.map(row=>[row.id,row]));
 const institutionName=lead=>nameOf((data.institutions||[]).find(row=>row.id===lead?.institution_id)||{})||lead?.title||'Prospecto';
 const push=(leadId,type,label,detail,rank,when=null,targetPage=null)=>{
   const lead=leadId?leadMap.get(leadId):null;
   if(leadId&&!lead)return;
   rows.push({leadId,type,label,detail,rank,when,targetPage,name:lead?institutionName(lead):label});
 };

 // Shared high-value events.
 (data.mail||[]).filter(row=>row.status==='NEW'&&row.lead_id).forEach(row=>push(row.lead_id,'Correo nuevo','Responder correo',row.subject||'Correo recibido',100,row.received_at||row.created_at));
 attentionRows().forEach(row=>push(row.id,'Solicitud web','Responder solicitud','Primera respuesta pendiente',96,row.attention_due_at||row.created_at));

 if(admin){
   const compensationTask=compensationSetupPending();
   if(compensationTask){
     rows.push({leadId:null,type:'Configuración crítica',label:'Definir contrato, sueldo y bono comercial',name:'Compensación del Ejecutivo Comercial',detail:'Debe quedar aprobada antes de calcular pagos variables o mostrar bonos en el dashboard.',rank:110,when:compensationTask.due_at||compensationTask.created_at,targetPage:'tasks'});
   }
   // Direction sees organization-wide exceptions and decisions.
   (data.tasks||[]).filter(row=>!['COMPLETED','CANCELLED'].includes(row.status)&&row.due_at&&Date.parse(row.due_at)<now.getTime()).forEach(row=>{
     push(row.lead_id||null,'Bloqueo operativo',row.title||'Tarea vencida','Tarea vencida del equipo',92,row.due_at,row.lead_id?null:'tasks');
   });
   (data.opportunities||[]).filter(row=>!['WON','LOST'].includes(row.stage)).forEach(row=>{
     const overdue=row.next_action_date&&Date.parse(row.next_action_date)<now.getTime();
     const strategic=['PROPOSAL','NEGOTIATION'].includes(row.stage);
     if(overdue||strategic){
       const label=overdue?'Decisión vencida':'Oportunidad avanzada';
       const detail=(enums.stage[row.stage]||row.stage||'Oportunidad')+(row.value?' · '+money(row.value):'');
       rows.push({leadId:row.lead_id||null,type:'Dirección',label,name:row.name||'Oportunidad',detail,rank:overdue?94:84,when:row.next_action_date||row.expected_close_date,targetPage:'opportunities'});
     }
   });
   (data.radar||[]).filter(row=>['CRITICAL','HIGH'].includes(row.classification)).slice(0,8).forEach(row=>{
     rows.push({leadId:row.lead_id||null,type:'Radar',label:'Revisar señal '+(enums.radarClass[row.classification]||row.classification),name:row.institution_name||'Señal comercial',detail:row.signal_summary||row.next_action||'Señal prioritaria',rank:row.classification==='CRITICAL'?91:82,when:row.created_at,targetPage:'radar'});
   });
   (data.meetings||[]).filter(row=>!['COMPLETED','CANCELLED'].includes(row.status)&&localDayKey(row.start_at)===today).forEach(row=>{
     rows.push({leadId:row.lead_id||null,type:'Agenda ejecutiva',label:row.title||'Reunión comercial',name:row.title||'Reunión',detail:row.start_at?date(row.start_at):'',rank:76,when:row.start_at,targetPage:'meetings'});
   });
 }else{
   // Seller sees only personal execution for today.
   (data.tasks||[]).filter(row=>!['COMPLETED','CANCELLED'].includes(row.status)&&row.lead_id&&row.due_at).forEach(row=>{
     const day=localDayKey(row.due_at);if(day===today||Date.parse(row.due_at)<now.getTime())push(row.lead_id,Date.parse(row.due_at)<now.getTime()?'Tarea vencida':'Tarea de hoy',row.title||'Completar tarea',row.priority||'',Date.parse(row.due_at)<now.getTime()?90:80,row.due_at);
   });
   leads.forEach(row=>{
     if(!row.next_action_date)return;
     const day=localDayKey(row.next_action_date),past=Date.parse(row.next_action_date)<now.getTime();
     if(day===today||past)push(row.id,past?'Seguimiento vencido':'Seguimiento de hoy',row.next_action||'Realizar seguimiento','',past?88:78,row.next_action_date);
   });
   (data.meetings||[]).filter(row=>!['COMPLETED','CANCELLED'].includes(row.status)&&localDayKey(row.start_at)===today).forEach(row=>{
     if(row.lead_id)push(row.lead_id,'Reunión de hoy',row.title||'Reunión comercial',row.start_at?date(row.start_at):'',75,row.start_at);
     else rows.push({leadId:null,type:'Reunión de hoy',label:row.title||'Reunión comercial',detail:row.start_at?date(row.start_at):'',rank:75,when:row.start_at,name:row.title||'Reunión',targetPage:'meetings'});
   });
 }
 return rows.sort((a,b)=>b.rank-a.rank||Date.parse(a.when||0)-Date.parse(b.when||0));
}
function renderDailyBriefing(){
 const target=$('dailyBriefingContent');if(!target)return;
 const admin=canViewDashboard(),rows=buildDailyBriefingActions();
 const title=$('dailyBriefingTitle');
 if(title)title.textContent=admin?'Briefing de Dirección':'Mi jornada comercial';
 const eyebrow=$('dailyBriefingDialog')?.querySelector('.eyebrow');
 if(eyebrow)eyebrow.textContent=admin?'DECISIONES Y EXCEPCIONES DE HOY':'ASUNTOS QUE REQUIEREN TU ATENCIÓN';
 if(!rows.length){
   target.innerHTML='<div class="daily-briefing-empty"><strong>'+(admin?'Sin excepciones ejecutivas pendientes.':'Sin asuntos comerciales pendientes.')+'</strong><span>'+(admin?'No hay correos nuevos, bloqueos, señales críticas ni decisiones vencidas que requieran Dirección.':'No hay correos nuevos, seguimientos vencidos ni decisiones que requieran tu intervención ahora.')+'</span></div>';
   return;
 }
 const grouped=new Map();
 rows.forEach(row=>{
   const key=row.leadId||row.targetPage+':'+row.name;
   const item=grouped.get(key)||{leadId:row.leadId,targetPage:row.targetPage,name:row.name,items:[],rank:row.rank};
   item.items.push(row);item.rank=Math.max(item.rank,row.rank);grouped.set(key,item);
 });
 const groups=[...grouped.values()].map(group=>{
   group.items.sort((a,b)=>b.rank-a.rank||Date.parse(b.when||0)-Date.parse(a.when||0));
   const mail=group.leadId?(data.mail||[]).filter(row=>row.lead_id===group.leadId&&row.status==='NEW').sort((a,b)=>Date.parse(b.received_at||b.created_at||0)-Date.parse(a.received_at||a.created_at||0))[0]:null;
   const primary=mail?group.items.find(item=>item.type==='Correo nuevo')||group.items[0]:group.items[0];
   const latestTime=Math.max(...group.items.map(item=>Date.parse(item.when||0)||0),mail?Date.parse(mail.received_at||mail.created_at||0)||0:0);
   const obsolete=group.items.filter(item=>item!==primary&&(latestTime>(Date.parse(item.when||0)||0)));
   group.primary=primary;group.mail=mail;group.obsolete=obsolete;group.related=Math.max(0,group.items.length-1);group.rank=mail?Math.max(105,group.rank):group.rank;
   return group;
 }).sort((a,b)=>b.rank-a.rank);
 const decisionCount=groups.length;
 const card=group=>{
   const primary=group.primary;
   const what=group.mail
     ?((group.mail.sender_name||group.name)+' respondió por correo'+(group.mail.received_at?' · '+date(group.mail.received_at):''))
     :(primary.label||primary.type);
   const detail=group.mail?(group.mail.summary||group.mail.subject||'Correo recibido pendiente de revisión.'):(primary.detail||'');
   const meaning=group.mail?'La conversación comercial cambió: existe una respuesta nueva que debes revisar antes de continuar con seguimientos anteriores.':(primary.type==='Tarea vencida'||primary.type==='Seguimiento vencido'?'El siguiente paso comprometido está vencido y requiere una decisión.':'Este asunto requiere tu intervención.');
   const action=group.mail?'Revisar la respuesta y decidir el siguiente paso.':primary.label;
   const button=group.leadId?'<button type="button" class="primary" data-daily-lead="'+esc(group.leadId)+'">'+(group.mail?'Revisar respuesta y actuar':'Abrir asunto y actuar')+'</button>':'<button type="button" class="primary" data-daily-page="'+esc(group.targetPage||'meetings')+'">'+(admin?'Abrir frente':'Abrir agenda')+'</button>';
   const related=group.related?'<details class="daily-briefing-related"><summary>'+group.related+' antecedente'+(group.related===1?'':'s')+' relacionado'+(group.related===1?'':'s')+'</summary><div>'+group.items.filter(item=>item!==primary).map(item=>'<p><b>'+esc(item.label)+'</b><span>'+esc(item.detail||'')+'</span></p>').join('')+'</div></details>':'';
   return '<article class="daily-briefing-item decision"><header><div><small>'+esc(group.mail?'CORREO NUEVO':primary.type)+'</small><h3>'+esc(group.name)+'</h3></div><span class="daily-priority">'+(group.rank>=90?'ALTA':'MEDIA')+'</span></header>'+
     '<div class="daily-decision"><div><small>QUÉ PASÓ</small><strong>'+esc(what)+'</strong><p>'+esc(detail)+'</p></div>'+
     '<div><small>QUÉ SIGNIFICA</small><p>'+esc(meaning)+'</p></div>'+
     '<div class="daily-next"><small>QUÉ HACER AHORA</small><strong>'+esc(action)+'</strong></div></div>'+related+'<footer>'+button+'</footer></article>';
 };
 target.innerHTML='<div class="daily-briefing-summary"><strong>'+decisionCount+' asunto'+(decisionCount===1?'':'s')+' requieren tu atención</strong><span>Una decisión principal por asunto · '+rows.length+' registros consolidados</span></div><div class="daily-briefing-list">'+groups.map(card).join('')+'</div>';
}
function openDailyBriefing(force=false){
 if(!profile||loading||busy||recovery)return;
 if(!force&&dailyBriefingShownForSession)return;
 dailyBriefingShownForSession=true;
 renderDailyBriefing();
 const dialog=$('dailyBriefingDialog');if(dialog&&!dialog.open)dialog.showModal();
}

function renderAttentionCenter(){
 const rows=attentionRows(),target=$('attentionContent');if(!target)return;
 if(!rows.length){target.innerHTML='<div class="panel empty">No hay solicitudes web pendientes de primera respuesta humana.</div>';return;}
 target.innerHTML='<div class="attention-list">'+rows.map(row=>{
  const institution=(data.institutions||[]).find(i=>i.id===row.institution_id);
  const contact=(data.contacts||[]).find(c=>c.id===row.contact_id);
  const due=row.attention_due_at||row.next_action_date;
  const overdue=due&&Date.parse(due)<Date.now();
  return '<article class="attention-item '+(overdue?'overdue':'')+'"><div><small>'+esc(row.routing_area||'COMMERCIAL')+'</small><h3>'+esc(institution?.name||row.title)+'</h3><p>'+esc(contact?nameOf(contact):'Contacto pendiente')+' · '+esc(waitLabel(row))+'</p><p><strong>'+(overdue?'SLA interno vencido':'SLA interno')+':</strong> '+esc(date(due))+'</p></div><div class="attention-actions"><button type="button" data-attention-open="'+row.id+'" class="primary">Abrir prospecto</button></div></article>';
 }).join('')+'</div>';
}
function openAttention(){
 if(loading||busy||!profile)return;renderAttentionCenter();$('attentionDialog').showModal();
}
function renderSellerManagement(){
 if(canViewDashboard()&&dataSource!=='demo'){
  $('dashboard').innerHTML=renderDirectionCases({...commercialDataView(),...directionData},{filter:directionFilter,search:directionSearch,user:profile,unavailable:directionUnavailable||!!failures.leads||!!failures.tasks});
  const input=$('directionSearch');if(input)input.oninput=event=>{directionSearch=event.target.value;const caret=event.target.selectionStart;renderSellerManagement();const next=$('directionSearch');next.focus({preventScroll:true});next.setSelectionRange(caret,caret);};
  return;
 }
  $('dashboard').innerHTML=renderSellerDashboard(commercialDataView(),{demo:dataSource==='demo',failures,searchQuery:sellerManagementSearch,caseFilter,currentUser:profile,canReply:writableFor('activities'),showSearch:true});
  const input=$('commercialSearch');
  if(input){
    input.addEventListener('input',event=>{
      sellerManagementSearch=event.target.value;
      const caret=event.target.selectionStart??sellerManagementSearch.length;
      renderSellerManagement();
      const next=$('commercialSearch');
      if(next){next.focus({preventScroll:true});next.setSelectionRange(caret,caret);}
    });
  }
}
function compensationSetupPending(){
 const task=(data.tasks||[]).find(row=>row.automation_key==='admin.define_seller_compensation.v1'&&!['COMPLETED','CANCELLED'].includes(row.status));
 return task||null;
}
function renderSellerCompensationNotice(){
 const node=$('sellerCompensationNotice');if(!node)return;
 const admin=canViewDashboard(),task=compensationSetupPending();
 if(admin||page==='leads'){node.hidden=true;node.replaceChildren();return;}
 node.hidden=false;
 node.innerHTML='<div><small>COMPENSACIÓN PENDIENTE</small><strong>Dirección debe definir tu contrato, sueldo y bono comercial.</strong><span>Tus ventas y desempeño ya se registran. El cálculo de sueldo, comisión o bono se activará únicamente cuando exista una regla contractual formal y aprobada.</span></div>'+
   '<button type="button" data-page="dashboard">Ver mi rendimiento</button>';
}
function render(){
 if(aiAssistant&&!$('aiAssistantPanel').hidden)aiAssistant.sync();
 renderWorkspaceControls();
 renderAttentionButton();
 renderSellerCompensationNotice();
 if(!accessible(page)){page='leads';pageIndex=0;$('search').value='';$('filter').value='';}
 if($('filter').dataset.page!==page){
  $('filter').dataset.page=page;
  $('filter').innerHTML='<option value="">Todos los estados / tipos</option>'+Object.entries(modules[page]?.options||{}).map(([key,value])=>'<option value="'+key+'">'+value+'</option>').join('');
 }
 const admin=canViewDashboard();
 $('appView').dataset.page=page;$('appView').dataset.source=dataSource;
 const sellerCommercialView=page==='leads';
 $('dashboard').hidden=page!=='dashboard'&&!sellerCommercialView;
 $('records').hidden=page==='dashboard'||sellerCommercialView;
 $('pageTitle').textContent=page==='dashboard'?(admin?'Dirección Comercial':'Mi rendimiento'):page==='now'?'Xicronix Ahora':!admin&&page==='prospects'?'Prospectos':page==='leads'?'Mis casos':modules[page].label;
 const target=page==='dashboard'?(admin?'institutions':'leads'):page==='now'?'leads':page;
 $('newBtn').hidden=page==='dashboard'||page==='now'||(!admin&&page==='leads')||target==='users'||!writableFor(target);
 $('newBtn').textContent='+ Crear '+modules[target].singular;
 $('newBtn').disabled=loading||busy||!writableFor(target)||!!failures[target];
 $('refreshBtn').disabled=loading||busy;
 document.querySelectorAll('[data-page]').forEach(button=>{
  button.classList.toggle('active',button.dataset.page===page);
  if(button.dataset.page===page)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
 });
 if(page==='dashboard')renderDashboard();
 else if(page==='leads'){
   renderSellerManagement();
 }else renderRecords();
 requestAnimationFrame(renderActivityRail);
}
const TERRITORIAL_REGION_CENTROIDS={
 'AMAZONAS':[-6.23,-77.87],'ANCASH':[-9.53,-77.53],'APURIMAC':[-13.63,-72.88],'AREQUIPA':[-16.40,-71.54],
 'AYACUCHO':[-13.16,-74.22],'CAJAMARCA':[-7.16,-78.51],'CALLAO':[-12.06,-77.15],'CUSCO':[-13.52,-71.97],
 'HUANCAVELICA':[-12.79,-74.97],'HUANUCO':[-9.93,-76.24],'ICA':[-14.07,-75.73],'JUNIN':[-12.07,-75.21],
 'LA LIBERTAD':[-8.11,-79.03],'LAMBAYEQUE':[-6.77,-79.84],'LIMA':[-12.05,-77.04],'LORETO':[-3.75,-73.25],
 'MADRE DE DIOS':[-12.59,-69.19],'MOQUEGUA':[-17.19,-70.94],'PASCO':[-10.68,-76.26],'PIURA':[-5.19,-80.63],
 'PUNO':[-15.84,-70.02],'SAN MARTIN':[-6.49,-76.36],'TACNA':[-18.01,-70.25],'TUMBES':[-3.57,-80.46],'UCAYALI':[-8.38,-74.55]
};
const TERRITORIAL_LIMA_CENTROIDS={
 'SAN ISIDRO':[-12.097,-77.036],'SANTIAGO DE SURCO':[-12.146,-77.006],'LA MOLINA':[-12.083,-76.947],
 'MIRAFLORES':[-12.122,-77.030],'PUEBLO LIBRE':[-12.074,-77.063],'SAN MIGUEL':[-12.078,-77.090],
 'ATE':[-12.026,-76.922],'LIMA':[-12.046,-77.043],'SURQUILLO':[-12.111,-77.013],'SAN BORJA':[-12.107,-76.999],
 'JESUS MARIA':[-12.075,-77.046],'MAGDALENA DEL MAR':[-12.091,-77.068],'LINCE':[-12.084,-77.034],
 'CHORRILLOS':[-12.176,-77.016],'VILLA EL SALVADOR':[-12.213,-76.937],'VILLA MARIA DEL TRIUNFO':[-12.163,-76.944],
 'SAN JUAN DE MIRAFLORES':[-12.163,-76.972],'LOS OLIVOS':[-11.970,-77.074],'COMAS':[-11.938,-77.057]
};
function normalizeTerritorialName(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim();}
function renderTerritorialMaps(){
 if(!canViewDashboard()||!window.L)return;
 const rows=(data.radar||[]).filter(row=>row.region||row.city);
 const departmentAgg=Array.isArray(data.territorialDepartment)?data.territorialDepartment:[];
 const limaAgg=Array.isArray(data.territorialLima)?data.territorialLima:[];
 const peruEl=document.getElementById('territorialPeruMap'),limaEl=document.getElementById('territorialLimaMap');
 if(!peruEl||!limaEl)return;
 const makeMap=(el,center,zoom)=>{
  if(el._leaflet_id)return null;
  el.replaceChildren();
  const map=L.map(el,{scrollWheelZoom:false,attributionControl:true}).setView(center,zoom);
  el._directorMap=map;
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© OpenStreetMap'}).addTo(map);
  return map;
 };
 const summaryEl=document.getElementById('directorCoverageMap');
 if(summaryEl&&summaryEl.getClientRects().length){
  const summaryMap=makeMap(summaryEl,[-9.2,-75],4);
  if(summaryMap){
   const geography=directorGeography(commercialDataView());
   for(const region of geography.regions){
    const coordinates=TERRITORIAL_REGION_CENTROIDS[region.label];if(!coordinates)continue;
    L.circleMarker(coordinates,{radius:Math.min(22,5+Math.sqrt(region.count)),color:'#35a5ff',fillColor:'#18c9ac',fillOpacity:.65,weight:2}).addTo(summaryMap)
     .bindPopup('<strong>'+esc(region.label)+'</strong><br>'+region.count+' '+esc(geography.unit)+' · '+region.percent.toLocaleString('es-PE',{maximumFractionDigits:1})+'%');
   }
  }
 }
 const peru=makeMap(peruEl,[-9.2,-75],5);
 if(peru){
  if(departmentAgg.length){
   const total=departmentAgg.reduce((sum,row)=>sum+Number(row.physical_accounts||0),0);
   departmentAgg.forEach(row=>{
    const key=normalizeTerritorialName(row.group_key);if(!key||!TERRITORIAL_REGION_CENTROIDS[key])return;
    const physical=Number(row.physical_accounts||0),decisions=Number(row.commercial_decisions||0);
    L.circleMarker(TERRITORIAL_REGION_CENTROIDS[key],{radius:Math.min(24,6+Math.sqrt(physical)*2.1),weight:Number(row.action_now||0)?4:Number(row.research_first||0)?3:2,fillOpacity:.58})
     .addTo(peru).bindPopup('<strong>'+esc(key)+'</strong><br>'+physical+' sedes procesadas · '+Math.round(physical/Math.max(1,total)*100)+'% de cobertura<br>'+decisions+' decisiones comerciales independientes<br>XPPS prom. '+(row.avg_xpps??'—')+' · XWIN prom. '+(row.avg_xwin??'—')+'<br>Readiness prom. '+(row.avg_readiness??'—')+' · '+Number(row.economic_profiles||0)+' perfiles económicos');
   });
  } else {
  const grouped=new Map();
  rows.forEach(row=>{
   const key=normalizeTerritorialName(row.region);if(!key||!TERRITORIAL_REGION_CENTROIDS[key])return;
   const g=grouped.get(key)||{count:0,score:0,critical:0,high:0,actionable:0};g.count++;g.score+=Number(row.weighted_score||0);
   if(row.classification==='CRITICAL')g.critical++;if(row.classification==='HIGH')g.high++;if(row.actionable)g.actionable++;grouped.set(key,g);
  });
  grouped.forEach((g,key)=>{
   L.circleMarker(TERRITORIAL_REGION_CENTROIDS[key],{radius:Math.min(24,7+g.count*2.4),weight:g.critical?4:g.high?3:2,fillOpacity:.58})
    .addTo(peru).bindPopup('<strong>'+esc(key)+'</strong><br>'+g.count+' señal(es)<br>Score prom. '+Math.round(g.score/g.count)+'<br>'+g.critical+' críticas · '+g.high+' altas<br>'+g.actionable+' accionables');
  });
  }
 }
 const lima=makeMap(limaEl,[-12.08,-77.02],10);
 if(lima){
  if(limaAgg.length){
   const total=limaAgg.reduce((sum,row)=>sum+Number(row.physical_accounts||0),0);
   limaAgg.forEach(row=>{
    const key=normalizeTerritorialName(row.group_key);const coord=TERRITORIAL_LIMA_CENTROIDS[key]||TERRITORIAL_LIMA_CENTROIDS.LIMA;
    const physical=Number(row.physical_accounts||0),decisions=Number(row.commercial_decisions||0);
    L.circleMarker(coord,{radius:Math.min(22,5+Math.sqrt(physical)*2.2),weight:Number(row.action_now||0)?4:Number(row.research_first||0)?3:2,fillOpacity:.58})
     .addTo(lima).bindPopup('<strong>'+esc(key)+'</strong><br>'+physical+' sedes procesadas · '+Math.round(physical/Math.max(1,total)*100)+'% de Lima<br>'+decisions+' decisiones comerciales independientes<br>XPPS prom. '+(row.avg_xpps??'—')+' · XWIN prom. '+(row.avg_xwin??'—')+'<br>'+Number(row.economic_profiles||0)+' perfiles económicos');
   });
  } else {
  const grouped=new Map();
  rows.filter(row=>normalizeTerritorialName(row.region)==='LIMA').forEach(row=>{
   let key=normalizeTerritorialName(row.city);
   if(key.includes('/'))key=key.split('/')[0].trim();
   const coord=TERRITORIAL_LIMA_CENTROIDS[key]||TERRITORIAL_LIMA_CENTROIDS.LIMA;
   const g=grouped.get(key)||{coord,count:0,score:0,critical:0,high:0,names:[]};g.count++;g.score+=Number(row.weighted_score||0);
   if(row.classification==='CRITICAL')g.critical++;if(row.classification==='HIGH')g.high++;g.names.push(row.institution_name);grouped.set(key,g);
  });
  grouped.forEach((g,key)=>{
   L.circleMarker(g.coord,{radius:Math.min(21,6+g.count*2.4),weight:g.critical?4:g.high?3:2,fillOpacity:.58})
    .addTo(lima).bindPopup('<strong>'+esc(key||'LIMA')+'</strong><br>'+g.count+' señal(es)<br>Score prom. '+Math.round(g.score/g.count)+'<br>'+g.critical+' críticas · '+g.high+' altas<br>'+g.names.slice(0,4).map(esc).join('<br>'));
  });
  }
 }
}
function renderDirectorResponsibilityCenter(viewData){
 const users=(viewData.users||[]).filter(row=>row.role==='SALES'||row.role==='MANAGER');
 const openOpps=(viewData.opportunities||[]).filter(row=>!['WON','LOST'].includes(row.stage));
 const negotiations=openOpps.filter(row=>['PROPOSAL','NEGOTIATION'].includes(row.stage));
 const openTasks=(viewData.tasks||[]).filter(row=>!['COMPLETED','CANCELLED'].includes(row.status));
 const overdueTasks=openTasks.filter(row=>row.due_at&&Date.parse(row.due_at)<Date.now()).length;
 const meetings=(viewData.meetings||[]).filter(row=>!['COMPLETED','CANCELLED'].includes(row.status)&&Date.parse(row.start_at)>=Date.now());
 const suppliers=viewData.supplier_relationships||[];
 const alliances=viewData.strategic_alliances||[];
 const currentGoals=(viewData.goals||[]).filter(row=>{
   const now=Date.now(),start=Date.parse(String(row.period_start||'')+'T00:00:00'),end=Date.parse(String(row.period_end||'')+'T23:59:59');
   return Number.isFinite(start)&&Number.isFinite(end)&&start<=now&&now<=end;
 });
 return '<section class="director-responsibility-center">'+
   '<header><div><small>RESPONSABILIDAD GERENCIAL</small><h2>Qué debe conducir Dirección</h2><p>Personas, objetivos, negociaciones y relaciones estratégicas. El detalle operativo permanece en los módulos especializados.</p></div></header>'+
   '<div class="director-responsibility-grid">'+
    '<button type="button" data-page="users"><small>EQUIPO Y CUMPLIMIENTO</small><strong>'+users.length+'</strong><span>'+overdueTasks+' tarea'+(overdueTasks===1?'':'s')+' vencida'+(overdueTasks===1?'':'s')+' del equipo</span></button>'+
    '<button type="button" data-page="goals"><small>METAS</small><strong>'+currentGoals.length+'</strong><span>objetivo'+(currentGoals.length===1?'':'s')+' vigente'+(currentGoals.length===1?'':'s')+'</span></button>'+
    '<button type="button" data-page="opportunities"><small>NEGOCIACIONES</small><strong>'+negotiations.length+'</strong><span>'+money(negotiations.reduce((s,row)=>s+(Number(row.value)||0),0))+' en propuesta/negociación</span></button>'+
    '<button type="button" data-page="meetings"><small>REUNIONES</small><strong>'+meetings.length+'</strong><span>compromisos futuros del equipo</span></button>'+
    '<button type="button" data-page="supplier_relationships"><small>PROVEEDORES</small><strong>'+suppliers.length+'</strong><span>'+suppliers.filter(row=>row.status==='NEGOTIATING').length+' en negociación</span></button>'+
    '<button type="button" data-page="strategic_alliances"><small>ALIANZAS</small><strong>'+alliances.filter(row=>row.status==='ACTIVE').length+'</strong><span>'+alliances.length+' relaciones registradas</span></button>'+
   '</div>'+
  '</section>';
}
function renderDashboard(){
 const admin=canViewDashboard();
 const viewData=commercialDataView();
 $('pageTitle').textContent=admin?(performancePage?performancePages[performancePage]:'Dirección Comercial'):'Mi rendimiento';
 if(admin&&performancePage){$('dashboard').innerHTML=renderPerformance(viewData,{page:performancePage,period:analyticsPeriod,filters:performanceFilters,adjustment:performanceAdjustment,demo:dataSource==='demo',failures});renderConnectionState();return;}
 $('dashboard').innerHTML=admin?renderExecutive(viewData,{demo:dataSource==='demo',failures,analyticsPeriod}):renderSellerDashboard(viewData,{demo:dataSource==='demo',failures});
 if(admin&&dataSource==='live'&&Array.isArray(data.territorialMacro)&&data.territorialMacro.length){
   const section=$('dashboard').querySelector('.territorial-intelligence');
   if(section){
     const total=data.territorialMacro.reduce((s,r)=>s+Number(r.physical_accounts||0),0);
     const decisions=data.territorialMacro.reduce((s,r)=>s+Number(r.commercial_decisions||0),0);
     const economic=data.territorialMacro.reduce((s,r)=>s+Number(r.economic_profiles||0),0);
     const head=section.querySelector('header');
     if(head)head.innerHTML='<div><small>INTELIGENCIA TERRITORIAL CONSOLIDADA</small><h2>¿Dónde está el potencial observable?</h2><p>'+total+' sedes procesadas · '+decisions+' unidades de decisión comercial independientes · '+economic+' perfiles económicos. No equivale a demanda total ni probabilidad de venta.</p></div><span>Snapshot V2.39</span>';
     const summary=section.querySelector('.territorial-summary');
     if(summary)summary.innerHTML=data.territorialMacro.map(row=>'<article><strong>'+Number(row.physical_accounts||0)+'</strong><span>'+esc(row.group_key)+'</span><small>'+Number(row.commercial_decisions||0)+' decisiones · XWIN '+(row.avg_xwin??'—')+'</small></article>').join('');
     const story=section.querySelector('.territorial-story');
     if(story)story.innerHTML=[
       'Lima concentra '+Number(data.territorialMacro.find(r=>r.group_key==='LIMA')?.physical_accounts||0)+' sedes procesadas, pero el mapa separa presencia física de decisiones independientes.',
       'El sur ya contiene '+Number(data.territorialMacro.find(r=>r.group_key==='SUR')?.xwin_count||0)+' observaciones XWIN y '+Number(data.territorialMacro.find(r=>r.group_key==='SUR')?.economic_profiles||0)+' perfiles económicos.',
       'Las zonas sin XPPS/XWIN permanecen como cobertura investigada, no como oportunidad comercial confirmada.',
       'La capa económica es un proxy comercial basado en evidencia; no es NSE oficial.'
     ].map((t,i)=>'<p><b>0'+(i+1)+'</b><span>'+esc(t)+'</span></p>').join('');
   }
 }
 renderConnectionState();
 if(admin)requestAnimationFrame(renderTerritorialMaps);
}
function openDirectorInsight(target){
 if(!canViewDashboard()||page!=='dashboard')return;
 if(target==='analytics'){openPerformance('overview');return;}
 const selector=target==='analytics'?'[data-analytics-section]':'.territorial-intelligence';
 const section=document.querySelector(selector);if(!section)return;
 let ancestor=section.parentElement;
 while(ancestor){if(ancestor.tagName==='DETAILS')ancestor.open=true;ancestor=ancestor.parentElement;}
 requestAnimationFrame(()=>{
  renderTerritorialMaps();
  for(const id of ['territorialPeruMap','territorialLimaMap'])$(id)?._directorMap?.invalidateSize();
  section.scrollIntoView({block:'start',behavior:'auto'});
 });
}
function openDirectorRecord(kind,id){
 if(!canViewDashboard())return;
 const rows=kind==='prospects'?liveProspectRows():data.radar||[];
 const row=rows.find(row=>String(row.id)===id);if(!row)return;
 navigate(kind);$('search').value=kind==='prospects'?(row.name||row.institution_name||row.canonical_name||''):(row.institution_name||'');
 aiSelected={kind,id};pageIndex=0;renderRecords();
}
function setAnalyticsPeriod(period){
 if(!canViewDashboard()||loading||busy||!['month','quarter','year'].includes(period))return;
 analyticsPeriod=period;renderDashboard();
 document.querySelector('[data-analytics-period="'+period+'"]')?.focus({preventScroll:true});
}
function openPerformance(next){
 if(!canViewDashboard()||loading||busy)return;
 if(next!=='direction'&&!Object.hasOwn(performancePages,next))return;
 performancePage=next==='direction'?null:next;
 const route=new URL(location.href);if(performancePage)route.searchParams.set('performance',performancePage);else route.searchParams.delete('performance');history.replaceState(history.state,'',route.pathname+route.search+route.hash);
 renderDashboard();
 document.querySelector('#pageTitle')?.focus({preventScroll:true});
 document.querySelector('#appHeader')?.scrollIntoView({block:'start'});
}
document.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b||loading||busy)return;
 if(b.dataset.performanceScroll){const region=b.closest('.performance-table-card')?.querySelector('.analytics-table-scroll');if(region)region.scrollBy({left:Number(b.dataset.performanceScroll)*region.clientWidth*.75,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return;}
 if(b.dataset.radarState){openRadarLifecycle(b.dataset.radarId,b.dataset.radarState);return;}
 if(b.dataset.radarHistory){openRadarLifecycle(b.dataset.radarHistory);return;}
 if(!canViewDashboard())return;
 if(b.dataset.executivePriority){const table=b.dataset.priorityTable;if(table==='radar'){openDirectorRecord('radar',b.dataset.executivePriority);}else if(['tasks','leads','opportunities'].includes(table)&&accessible(table)){openEditor(table,b.dataset.executivePriority);}return;}
 if(b.dataset.performancePage){openPerformance(b.dataset.performancePage);return;}
 if(b.hasAttribute('data-performance-calculate')){performanceAdjustment=Math.min(50,Math.max(0,Number(document.querySelector('[data-performance-adjustment]')?.value)||0));renderDashboard();return;}
 if(b.dataset.performanceRecord){const table=b.dataset.performanceTable;if(['opportunities','expenses','tasks'].includes(table)&&accessible(table)){openEditor(table,b.dataset.performanceRecord);}return;}
 if(b.hasAttribute('data-performance-export')){
  const content=performanceCSV(commercialDataView(),{page:performancePage,period:analyticsPeriod,filters:performanceFilters,adjustment:performanceAdjustment,demo:dataSource==='demo',failures});
  if(content===null)return;
  const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='xicronix-'+performancePage+'-'+analyticsPeriod+'-'+(dataSource==='demo'?'SIMULADO':'REAL')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
});
document.addEventListener('change',event=>{
 if(!canViewDashboard()||loading||busy)return;
 const target=event.target;
 if(target.dataset.performanceFilter){performanceFilters[target.dataset.performanceFilter]=target.value;renderDashboard();}
 if(target.hasAttribute('data-performance-adjustment')){performanceAdjustment=Math.min(50,Math.max(0,Number(target.value)||0));renderDashboard();}
});
function exportAnalytics(){
 if(!canViewDashboard()||loading||busy||['opportunities','goals','expenses'].some(key=>failures[key]))return;
 const content=analyticsCSV(data,{period:analyticsPeriod,demo:dataSource==='demo'});
 const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8;'}));
 const link=document.createElement('a');link.href=url;link.download='xicronix-rendimiento-'+(dataSource==='demo'?'SIMULADO-':'')+analyticsPeriod+'-'+new Date().toISOString().slice(0,10)+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function scopedRows(table){
 if(!accessible(table)&&table!=='scores')return [];
 const rows=scopeWorkspaceData(data,profile,currentActor(),workspace)[table]||[];
 return table==='tasks'?rows.filter(isCommercialTask):rows;
}
function renderTaskPrioritySummary(){
 if(canViewDashboard()||page!=='tasks')return '';
 const rows=sortTasksByUrgency(scopedRows('tasks').filter(row=>!['COMPLETED','CANCELLED'].includes(row.status)),Date.now());
 const overdue=rows.filter(row=>taskUrgency(row).band==='OVERDUE').length;
 const next72=rows.filter(row=>['TODAY','SOON'].includes(taskUrgency(row).band)).length;
 const unscheduled=rows.filter(row=>taskUrgency(row).band==='UNSCHEDULED').length;
 const top=rows[0];
 return '<article class="seller-focus panel task-focus"><div><h2>Qué atender primero</h2><p>'+(top?'Primero: '+esc(top.title)+(taskUrgency(top).hasDate?' · '+esc(date(top.due_at)):' · sin fecha definida'):'No hay tareas abiertas.')+'</p></div><div class="seller-focus-metrics"><span><b>'+overdue+'</b><small>Vencidas</small></span><span><b>'+next72+'</b><small>Próximas 72 h</small></span><span><b>'+unscheduled+'</b><small>Sin fecha</small></span></div></article>';
}
function renderSellerWorkspaceSummary(){
 if(canViewDashboard()||page!=='leads')return '';
 const rows=scopedRows('leads'),scores=data.scores||[],now=Date.now();
 const active=rows.filter(row=>!['DISQUALIFIED','CONVERTED'].includes(row.status)).length;
 const due=rows.filter(row=>row.next_action_date&&Date.parse(row.next_action_date)<=now+7*86400000).length;
 const high=rows.filter(row=>Number(scores.find(score=>score.lead_id===row.id)?.total_score||0)>=75).length;
 const urgent=rows.filter(row=>row.next_action_date&&Date.parse(row.next_action_date)<now).length;
 return '<section class="portfolio-strip"><span><b>'+active+'</b><small>Prospectos activos</small></span><span><b>'+high+'</b><small>Potencial alto</small></span><span><b>'+due+'</b><small>Seguimientos ≤7 días</small></span><span class="'+(urgent?'warn':'')+'"><b>'+urgent+'</b><small>Vencidos</small></span></section>';
}
function leadMatchesSellerQuickFilter(row){
 if(page!=='leads'||!sellerQuickFilter)return true;
 if(sellerQuickFilter==='active')return !['DISQUALIFIED','CONVERTED'].includes(row.status);
 if(sellerQuickFilter==='mature')return Number(row.maturity_percent||0)>=70;
 if(sellerQuickFilter==='action'){
   const relatedTasks=(data.tasks||[]).filter(task=>task.lead_id===row.id&&!['COMPLETED','CANCELLED'].includes(task.status));
   const urgentTask=relatedTasks.some(task=>['OVERDUE','TODAY'].includes(taskUrgency(task,Date.now()).band));
   const overdueLead=row.next_action_date&&Date.parse(row.next_action_date)<=Date.now();
   return urgentTask||overdueLead;
 }
 if(sellerQuickFilter==='meeting')return (data.meetings||[]).some(meeting=>meeting.lead_id===row.id&&!['COMPLETED','CANCELLED'].includes(meeting.status)&&Date.parse(meeting.start_at)>=Date.now());
 return true;
}
function filtered(){const config=modules[page];let rows=filterRecords(filterExecutiveRows(scopedRows(page),page,executiveFilter,executiveOwner),$('search').value,config.filter,$('filter').value,row=>[relatedName(row),relationName('lead_id',row),row.supplier_sku,row.supplier_name,enums.documentCategory[row.category]].filter(Boolean).join(' '));rows=rows.filter(leadMatchesSellerQuickFilter);if(page==='tasks')return sortTasksByUrgency(rows,Date.now());if(page==='meetings')return rows.slice().sort((a,b)=>String(a.start_at||'').localeCompare(String(b.start_at||'')));return page==='expenses'?rows.slice().sort((a,b)=>String(b.expense_date||'').localeCompare(String(a.expense_date||''))||String(b.created_at||'').localeCompare(String(a.created_at||''))):rows;}
function urgencyCell(row){
 const u=taskUrgency(row,Date.now());
 const cls=['OVERDUE','TODAY'].includes(u.band)?'warn':['SOON','WEEK'].includes(u.band)?'active':'';
 return '<div class="task-urgency '+cls+'"><strong>'+esc(u.label)+'</strong><small>Importancia: '+esc(enums.priority[row.priority]||row.priority||'Sin definir')+'</small><small>'+(u.hasDate?esc(date(row.due_at)):'Debe definirse una fecha')+'</small></div>';
}
function maturityCell(row){
 const score=(data.scores||[]).find(item=>item.lead_id===row.id);
 const potential=score?Math.max(0,Math.min(100,Number(score.total_score)||0)):null;
 const maturity=Math.max(0,Math.min(100,Number(row.maturity_percent)||0));
 return '<div class="score-cell commercial-progress" aria-label="Madurez '+maturity+'%"><div class="commercial-progress-head"><strong>Madurez '+maturity+'%</strong><small>'+esc(milestoneLabel(row.commercial_milestone))+'</small></div><div class="score-track"><i style="width:'+maturity+'%"></i></div><small>Potencial calculado: '+(potential===null?'pendiente':potential+'%')+'</small></div>';
}
function scoreCell(row){
 const score=(data.scores||[]).find(item=>item.lead_id===row.id);
 const value=score?Math.max(0,Math.min(100,Number(score.total_score)||0)):0;
 const opportunity=(data.opportunities||[]).find(item=>item.lead_id===row.id);
 const label=row.status==='CONVERTED'?'Potencial al convertir':'Potencial';
 const recommendation=row.status==='CONVERTED'?(opportunity?'Lead convertido · continuar '+(enums.stage[opportunity.stage]||'oportunidad'):'Lead convertido · crear o vincular una oportunidad'):(score?.recommendation||'Pendiente de interacción');
 return '<div class="score-cell" aria-label="'+label+' '+(score?value+'%':'pendiente')+'"><div class="score-track"><i style="width:'+value+'%"></i></div><strong>'+(score?value+'%':'—')+'</strong><small>'+esc(recommendation)+'</small></div>';
}
function openActivityForLead(leadId){
 const lead=scopedRows('leads').find(row=>row.id===leadId);if(!lead)return false;
 return openEditor('activities',null,{lead_id:leadId,institution_id:lead.institution_id||'',contact_id:lead.contact_id||'',action_code:'',type:'',subject:'',outcome:'',occurred_at:new Date().toISOString()});
}
function openTaskForLead(leadId){
 const lead=scopedRows('leads').find(row=>row.id===leadId);if(!lead)return false;
 if(openEditor('tasks',null,{lead_id:leadId,institution_id:lead.institution_id||'',contact_id:lead.contact_id||'',title:'',status:'PENDING',priority:'MEDIUM'})){closeLeadDetails(false);return true;}return false;
}
function meetingConflictRows(row,startAt,endAt,ownerId){
 const start=Date.parse(startAt),end=Date.parse(endAt);if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!ownerId)return [];
 return (data.meetings||[]).filter(item=>item.id!==row?.id&&item.owner_user_id===ownerId&&item.status!=='CANCELLED'&&Date.parse(item.start_at)<end&&Date.parse(item.end_at)>start);
}
function updateMeetingPreview(){
 if(editTable!=='meetings')return;
 const target=$('meetingPreview');if(!target)return;
 const start=$('field-start_at')?.value,end=$('field-end_at')?.value,ownerId=$('field-owner_user_id')?.value||currentActor();
 if(!start||!end){target.textContent='Define inicio y fin para comprobar cruces de agenda.';target.className='meeting-preview full';return;}
 const startIso=new Date(start).toISOString(),endIso=new Date(end).toISOString();
 if(Date.parse(endIso)<=Date.parse(startIso)){target.textContent='La hora de fin debe ser posterior al inicio.';target.className='meeting-preview full warn';return;}
 const current=editId?scopedRows('meetings').find(row=>row.id===editId):null;
 const conflicts=meetingConflictRows(current,startIso,endIso,ownerId);
 target.textContent=conflicts.length?'Conflicto detectado con '+conflicts.length+' reunión(es): '+conflicts.slice(0,2).map(row=>row.title).join(' · '):'Sin cruces con las reuniones registradas en el CRM.';
 target.className='meeting-preview full'+(conflicts.length?' warn':'');
}
function openMeetingForLead(leadId){
 const lead=scopedRows('leads').find(row=>row.id===leadId);if(!lead)return;
 const institution=(data.institutions||[]).find(row=>row.id===lead.institution_id);
 if(openEditor('meetings',null,{lead_id:leadId,institution_id:lead.institution_id||'',contact_id:lead.contact_id||'',title:'Reunión · '+(institution?.name||lead.title),status:'SCHEDULED',attendee_status:'NOT_SENT',mode:'ONLINE',owner_user_id:lead.owner_user_id||currentActor()}))closeLeadDetails(false);
}
function openDeliverableForLead(leadId){
 const lead=scopedRows('leads').find(row=>row.id===leadId);if(!lead)return;
 if(openEditor('deliverables',null,{lead_id:leadId,institution_id:lead.institution_id||'',contact_id:lead.contact_id||'',title:'',direction:'XICRONIX_TO_CLIENT',status:'PENDING'}))closeLeadDetails(false);
}
function openDocumentForLead(leadId){
 const lead=scopedRows('leads').find(row=>row.id===leadId);if(!lead)return;
 if(openEditor('documents',null,{lead_id:leadId,institution_id:lead.institution_id||'',contact_id:lead.contact_id||'',title:'',category:'REQUEST_DIAGNOSIS',status:'DRAFT'}))closeLeadDetails(false);
}
function currentDocumentVersion(documentId){
 return (data.document_versions||[]).find(row=>row.document_id===documentId&&row.is_current)
   ||(data.document_versions||[]).filter(row=>row.document_id===documentId).sort((a,b)=>Number(b.version_number)-Number(a.version_number))[0]
   ||null;
}
async function openPrivateStoragePath(storagePath){
 if(!storagePath){notice('Este documento todavía no tiene un archivo cargado.',true);return;}
 const popup=window.open('about:blank','_blank','noopener,noreferrer');
 try{
  const {data:signed,error}=await sb.storage.from('crm-documents').createSignedUrl(storagePath,300);
  if(error||!signed?.signedUrl)throw error||new Error('signed_url_failed');
  if(popup)popup.location=signed.signedUrl;else window.open(signed.signedUrl,'_blank','noopener,noreferrer');
 }catch(error){if(popup)popup.close();notice('No se pudo abrir el archivo privado. Actualiza e inténtalo nuevamente.',true);}
}
async function openDocumentFile(documentId){
 const document=(data.documents||[]).find(row=>row.id===documentId);if(!document)return;
 const version=currentDocumentVersion(documentId);
 return openPrivateStoragePath(version?.storage_path);
}
async function openDocumentVersion(versionId){
 const version=(data.document_versions||[]).find(row=>row.id===versionId);if(!version)return;
 return openPrivateStoragePath(version.storage_path);
}
function safeStorageFileName(name){
 return String(name||'archivo').normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/-+/g,'-').slice(0,120)||'archivo';
}
function commercialUrgency(tasks,meetings){
 const pending=tasks.filter(row=>!['COMPLETED','CANCELLED'].includes(row.status));
 const top=pending[0],u=top?taskUrgency(top,Date.now()):null;
 if(u&&['OVERDUE','TODAY'].includes(u.band))return {label:'Alta',className:'critical'};
 if(u&&['SOON','WEEK'].includes(u.band))return {label:'Media',className:'moderate'};
 const nextMeeting=meetings.find(row=>!['COMPLETED','CANCELLED'].includes(row.status)&&Date.parse(row.start_at)>=Date.now());
 if(nextMeeting&&Date.parse(nextMeeting.start_at)-Date.now()<=72*3600000)return {label:'Media',className:'moderate'};
 return {label:'Baja',className:'favorable'};
}
function commercialPotential(score){
 if(!score)return {label:'Pendiente',className:'moderate'};
 const value=Math.max(0,Math.min(100,Number(score.total_score)||0));
 return value>=75?{label:'Alto',className:'favorable',value}:value>=50?{label:'Medio',className:'moderate',value}:{label:'Bajo',className:'critical',value};
}
function commercialHealth(lead,urgency,potential){
 const maturity=Math.max(0,Math.min(100,Number(lead.maturity_percent)||0));
 if(urgency.label==='Alta'&&maturity<50)return {label:'Crítico',className:'critical'};
 if(potential.label==='Alto'&&urgency.label!=='Alta'&&maturity>=30)return {label:'Favorable',className:'favorable'};
 return {label:'Moderado',className:'moderate'};
}
function nextCommercialAction(lead,tasks,meetings){
 const pending=tasks.filter(row=>!['COMPLETED','CANCELLED'].includes(row.status));
 if(pending[0])return pending[0].title;
 const nextMeeting=meetings.find(row=>!['COMPLETED','CANCELLED'].includes(row.status)&&Date.parse(row.start_at)>=Date.now());
 if(nextMeeting)return 'Preparar y realizar: '+nextMeeting.title;
 return lead.next_action||'Definir la siguiente acción comercial.';
}
function updateMovementPreview(){
 if(editTable!=='activities')return;
 const target=$('movementPreview'),action=$('field-action_code')?.value||'';
 if(target)target.textContent=action?movementMilestoneHelp(action):'Selecciona la acción que realmente ocurrió. Solo los hitos definidos modifican la madurez comercial.';
 if(target&&assistantEditorOpportunity){const stage={PROPOSAL_SENT:'Propuesta',PROPOSAL_PRESENTED:'Propuesta',PROPOSAL_REVISED_SENT:'Propuesta',NEGOTIATION_STARTED:'Negociación',CONDITIONS_AGREED:'Negociación',SALE_WON:'Ganada',PURCHASE_ORDER_RECEIVED:'Ganada',CONTRACT_SIGNED:'Ganada',OPPORTUNITY_LOST:'Perdida',SALE_CANCELLED:'Perdida'}[action];if(stage)target.textContent+=' Requiere autorización: al guardar este movimiento, la oportunidad vinculada pasará a '+stage+'. Guardar confirma este cambio.';}
}
function applyLocalMovementMilestone(payload){
 const code=ACTION_MILESTONE[payload.action_code],meta=code&&MILESTONE_META[code];if(!meta||!payload.lead_id)return;
 const lead=demoData?.leads?.find(row=>row.id===payload.lead_id);if(!lead)return;
 const current=milestonePercent(lead.commercial_milestone);
 if(current<meta.percent){lead.commercial_milestone=code;lead.maturity_percent=meta.percent;lead.milestone_updated_at=payload.occurred_at||new Date().toISOString();}
}

function safeExternalUrl(value){
 try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)?url.href:'';}catch(_error){return '';}
}

function radarPhoneHref(value){
 const digits=String(value||'').replace(/\D/g,'');
 return digits ? 'tel:+'+(digits.startsWith('51')?digits:'51'+digits) : '';
}
function radarWhatsappHref(value){
 const digits=String(value||'').replace(/\D/g,'');
 return digits ? 'https://wa.me/'+(digits.startsWith('51')?digits:'51'+digits) : '';
}
function zohoMailComposeHref(row){
 const email=String(row?.contact_email||'').trim();
 if(!email)return '';
 return 'https://mail.zoho.com/zm/#compose';
}
function zohoMailMessageHref(row){
 const folder=String(row?.provider_folder_id||'').trim();
 const message=String(row?.provider_message_id||'').trim();
 if(!folder||!message)return '';
 return 'https://mail.zoho.com/zm/#mail/folder/'+encodeURIComponent(folder)+'/p/'+encodeURIComponent(message);
}
function leadZohoHref(lead,contact,institution){
 const email=String(contact?.email||institution?.email||'').trim().toLowerCase();
 const related=(data.mail||[]).filter(row=>
   row.lead_id===lead?.id||
   (contact?.id&&row.contact_id===contact.id)||
   (email&&String(row.from_address||'').trim().toLowerCase()===email)
 ).sort((a,b)=>String(b.received_at||b.created_at||'').localeCompare(String(a.received_at||a.created_at||'')));
 const direct=related.find(row=>zohoMailMessageHref(row));
 if(direct)return zohoMailMessageHref(direct);
 return zohoMailComposeHref({contact_email:email,institution_name:institution?.name||lead?.title||'Prospecto'});
}
function smartMailDraftForLead(lead,mailId=null){
 const contact=(data.contacts||[]).find(row=>row.id===lead?.contact_id);
 const institution=(data.institutions||[]).find(row=>row.id===lead?.institution_id);
 const activities=(data.activities||[]).filter(row=>row.lead_id===lead?.id).sort((a,b)=>String(b.occurred_at||'').localeCompare(String(a.occurred_at||'')));
 const latest=activities[0]||null;
 const institutionName=institution?.name||lead?.title||'su institución';
 const relatedMail=caseInboundMail(lead,data);
 const reply=buildCaseReply(lead,data,{mailId});
 const inbound=relatedMail.find(row=>row.id===reply.mailId)||null;
 const email=String(inbound?reply.fromAddress:contact?.email||institution?.email||'').trim();
 const subject=inbound?.subject?('Re: '+String(inbound.subject).replace(/^Re:\s*/i,'')):'Xicronix | '+institutionName;
 const threadVerified=!inbound||/^<[^\s<>\r\n]+@[^\s<>\r\n]+>$/.test(reply.messageId||'')&&(reply.messageId||'').length<=250;
 const blockedReason=reply.sendBlocked?reply.reason:inbound&&!threadVerified?'Envío bloqueado: falta la cabecera original que identifica este hilo. Recupera el mensaje original antes de responder.':inbound&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?'Envío bloqueado: falta el remitente acreditado del mensaje.':'';
 const sourceKey=JSON.stringify([lead.id,inbound?.id||null,email.toLowerCase(),subject,reply.contextText||'',reply.at||null,reply.complete===true,reply.linked,reply.messageId||'',blockedReason]);
 const sourceSnapshot=inbound?JSON.stringify({id:inbound.id,lead_id:lead.id,from_address:email.toLowerCase(),subject:reply.subject,received_at:Number.isFinite(Date.parse(reply.at))?new Date(reply.at).toISOString():null,message_id:reply.messageId,content:reply.contextText}):null;
 const recommendation='Selecciona solo los archivos que acompañan esta respuesta: hasta 10 adjuntos y 20 MiB en total.';
 const recommendedCategories=Object.keys(enums.documentCategory);
 const body=blockedReason?'':reply.body;
 const docs=(data.documents||[]).filter(row=>row.lead_id===lead?.id&&['CURRENT','SENT','SIGNED'].includes(row.status)).sort((a,b)=>String(b.updated_at||'').localeCompare(String(a.updated_at||'')));
 const suggestedDocs=docs.filter(row=>recommendedCategories.includes(row.category));
 const thread=inbound&&zohoMailMessageHref(inbound)?inbound:null;
 return {lead,contact,institution,email,subject,body,reply,recommendation,recommendedCategories,docs,suggestedDocs,thread,latest,inbound,sourceKey,sourceSnapshot,blockedReason};
}
function unconfirmedMailForLead(leadId){
 return [...(data.commercial_mail_outbox||[]).filter(row=>row.lead_id===leadId&&caseOutboundStatus(row)?.kind==='uncertain'),...(data.activities||[]).filter(row=>row.lead_id===leadId&&caseUnconfirmedMailActivity(row))];
}
function openSmartMailDraft(leadId,mailId=null){
 const lead=scopedRows('leads').find(row=>row.id===leadId);if(!lead)return;
 if(unconfirmedMailForLead(leadId).length){openLeadDetails(leadId);return;}
 const draft=smartMailDraftForLead(lead,mailId);
 if(!writableFor('activities')){notice('Tu cuenta solo puede consultar este caso.',true);return;}
 if(!draft.email&&!draft.inbound&&!draft.reply.mailId){notice('Este caso todavía no tiene un correo registrado.',true);return;}
 const folderLabels=(draft.recommendedCategories||[]).map(key=>enums.documentCategory[key]||key);
 const matching=draft.docs||[];
 const materialButtons=matching.length
  ?matching.map(row=>'<button type="button" class="smart-material-option" data-smart-material="'+esc(row.id)+'"><span>Adjuntar · '+esc(row.title||'Documento')+'</span><small>'+esc(enums.documentCategory[row.category]||row.category||'Documento')+'</small></button>').join('')
  :['INSTITUTIONAL_BROCHURES'].map(key=>'<button type="button" class="smart-material-option upload" data-smart-upload-category="'+esc(key)+'" data-smart-upload-lead="'+esc(lead.id)+'"><span>Subir material</span><small>'+esc(enums.documentCategory[key]||key)+'</small></button>').join('');
 smartMailState={leadId:String(lead.id),requestedMailId:mailId,replyToInboxId:draft.inbound?.id||null,sourceKey:draft.sourceKey,draftKey:JSON.stringify([leadId,draft.sourceKey]),blocked:!!draft.blockedReason,pending:false};
 $('smartMailTitle').textContent=draft.inbound?'Responder al mensaje · '+(draft.inbound.subject||'(Sin asunto)'):'Responder · '+(draft.institution?.name||draft.lead.title||'Caso');
 $('smartMailContent').innerHTML=
  '<section class="smart-mail-context"><p>Revisa el mensaje antes de enviar. Este borrador usa reglas locales, sin una consulta nueva a IA.</p><p>'+esc(draft.reply.reason)+'</p>'+(draft.reply.contextText?'<details open><summary>'+esc(draft.reply.source||'Contexto')+(draft.reply.at?' · '+esc(date(draft.reply.at)):'')+'</summary><p class="smart-mail-original">'+esc(draft.reply.contextText)+'</p></details>':'')+'</section>'+
  '<div id="smartMailFeedback" class="notice" role="status" aria-live="polite" hidden></div>'+
  '<section class="smart-mail-recipient">'+
    '<label><span>Para</span><input id="smartMailTo" type="email" maxlength="254" value="'+esc(draft.email)+'" autocomplete="off"></label>'+
    '<label><span>Asunto</span><input id="smartMailSubject" type="text" maxlength="200" value="'+esc(draft.subject)+'" autocomplete="off"></label>'+
  '</section>'+
  '<section class="smart-mail-body"><header><div><small>BORRADOR PARA REVISAR</small><h3>Mensaje</h3></div><span class="smart-mail-status">'+(draft.inbound?'Mensaje seleccionado':'Nuevo correo')+'</span></header><textarea id="smartMailBody" rows="14" maxlength="20000" aria-label="Mensaje de respuesta">'+esc(draft.body)+'</textarea></section>'+
  '<section class="smart-mail-assets"><header><div><small>REPOSITORIO COMERCIAL</small><h3>Adjuntos del caso</h3></div><span id="smartMaterialCount">0 adjuntos</span></header><div id="smartAttachmentTray" class="smart-attachment-tray" hidden></div><div class="smart-material-grid">'+materialButtons+'</div><p>'+esc(draft.recommendation)+'</p></section>'+
  '<footer class="smart-mail-actions"><button id="smartMailSend" type="button" class="primary" data-send-smart-mail="'+esc(lead.id)+'"'+(draft.blockedReason?' disabled':'')+'>'+ (draft.inbound?'Enviar respuesta':'Enviar correo')+'</button><small>Se enviará desde info@xicronix.com. El envío no cierra el caso ni confirma entrega al destinatario.</small></footer>';
 const saved=smartMailDrafts.get(smartMailState.draftKey);
 if(saved&&!draft.blockedReason){$('smartMailTo').value=saved.to;$('smartMailSubject').value=saved.subject;$('smartMailBody').value=saved.body;for(const id of saved.selected)toggleSmartMaterial(id);}
 setSmartMailBusy(false);
 if(draft.blockedReason)smartMailFeedback(draft.blockedReason,true);
 $('smartMailDialog').showModal();
}
function rememberSmartMailDraft(){
 if(!smartMailState?.leadId||smartMailState.sent)return;
 smartMailDrafts.set(smartMailState.draftKey,{to:$('smartMailTo')?.value||'',subject:$('smartMailSubject')?.value||'',body:$('smartMailBody')?.value||'',selected:Array.from($('smartMailContent')?.querySelectorAll('.smart-material-option.selected')||[]).map(node=>node.dataset.smartMaterial).filter(Boolean)});
}
function toggleSmartMaterial(id){
 if(busy)return;
 const button=document.querySelector('[data-smart-material="'+CSS.escape(id)+'"]');if(!button)return;
 button.classList.toggle('selected');
 const selected=Array.from(document.querySelectorAll('.smart-material-option.selected')).map(node=>node.dataset.smartMaterial).filter(Boolean);
 const docs=(data.documents||[]).filter(row=>selected.includes(String(row.id)));
 const count=docs.length;
 const label=$('smartMaterialCount');if(label)label.textContent=count+' adjunto'+(count===1?'':'s');
 const tray=$('smartAttachmentTray');
 if(tray){
   tray.hidden=!count;
   tray.innerHTML=count?docs.map(row=>'<span>📎 '+esc(row.title||'Documento')+'</span>').join(''):'';
 }
}
function uploadSmartMaterial(leadId,category){
 const lead=scopedRows('leads').find(row=>row.id===leadId);if(!lead||busy||loading)return;
 const to=$('smartMailTo')?.value||'';
 const subject=$('smartMailSubject')?.value||'';
 const body=$('smartMailBody')?.value||'';
 const selected=Array.from(document.querySelectorAll('.smart-material-option.selected')).map(node=>node.dataset.smartMaterial).filter(Boolean);
 rememberSmartMailDraft();
 smartMailUploadState={leadId,requestedMailId:smartMailState?.requestedMailId||null,sourceKey:smartMailState?.sourceKey,category:category||'INSTITUTIONAL_BROCHURES',to,subject,body,selected};
 const input=document.createElement('input');
 input.type='file';
 input.accept='.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.webp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
 input.addEventListener('change',async()=>{
   const file=input.files?.[0];if(!file){smartMailUploadState=null;return;}
   await uploadSmartMaterialFile(lead,file,smartMailUploadState.category);
 });
 input.click();
}

async function uploadSmartMaterialFile(lead,file,category){
 if(!lead||!file||!profile?.organization_id||!session?.user?.id)return;
 if(file.size>20971520){smartMailFeedback('El archivo supera el límite de 20 MiB por correo.',true);return;}
 const org=profile.organization_id,userId=session.user.id;
 busy=true;render();smartMailFeedback('Cargando material al repositorio…');
 let createdId=null,uploadedPath=null;
 try{
   const title=String(file.name||'Material comercial').replace(/\.[^.]+$/,'').trim()||'Material comercial';
   const payload={
     organization_id:org,
     lead_id:lead.id,
     institution_id:lead.institution_id||null,
     contact_id:lead.contact_id||null,
     title,
     category:category||'INSTITUTIONAL_BROCHURES',
     status:'CURRENT',
     document_date:new Date().toISOString().slice(0,10),
     notes:'Cargado desde correo asistido',
     created_by:userId
   };
   const inserted=await sb.from('documents').insert(payload).select('*').single();
   if(inserted.error)throw inserted.error;
   createdId=inserted.data.id;
   const fileName=safeStorageFileName(file.name);
   uploadedPath=org+'/'+lead.id+'/'+createdId+'/v1/'+Date.now()+'-'+fileName;
   const uploaded=await sb.storage.from('crm-documents').upload(uploadedPath,file,{contentType:file.type||undefined,upsert:false});
   if(uploaded.error)throw uploaded.error;
   const registered=await sb.rpc('crm_register_document_version',{
     p_document_id:createdId,
     p_storage_path:uploadedPath,
     p_file_name:file.name,
     p_mime_type:file.type||null,
     p_size_bytes:file.size,
     p_status:'CURRENT',
     p_notes:'Cargado desde correo asistido'
   });
   if(registered.error)throw registered.error;
   busy=false;
   await reload();
   const state=smartMailUploadState;
   smartMailUploadState=null;
   if(state){
     openSmartMailDraft(state.leadId,state.requestedMailId);
     requestAnimationFrame(()=>{
       if(smartMailState?.sourceKey!==state.sourceKey||smartMailState?.blocked){smartMailFeedback('El contexto del caso cambió durante la carga. Revisa el mensaje antes de restaurar el borrador.',true);return;}
       if($('smartMailTo'))$('smartMailTo').value=state.to;
       if($('smartMailSubject'))$('smartMailSubject').value=state.subject;
       if($('smartMailBody'))$('smartMailBody').value=state.body;
       [...state.selected,createdId].forEach(id=>{
         const button=document.querySelector('[data-smart-material="'+CSS.escape(String(id))+'"]');
         if(button&&!button.classList.contains('selected'))toggleSmartMaterial(String(id));
       });
     });
   }
   smartMailFeedback('Material cargado y seleccionado. Se adjuntará al enviar.');
 }catch(error){
   if(uploadedPath){try{await sb.storage.from('crm-documents').remove([uploadedPath]);}catch(_cleanup){}}
   if(createdId){try{await sb.from('documents').delete().eq('id',createdId).eq('organization_id',org);}catch(_cleanup){}}
   busy=false;smartMailUploadState=null;render();notice(errorText(error),true);
 }
}

async function rememberSmartMailHandoff(lead,draft,to,subject,body,selectedDocs){
 if(dataSource!=='live'||!profile?.organization_id||!session?.user?.id)return;
 const notes=[
   body,
   selectedDocs.length?'Material preparado: '+selectedDocs.map(row=>row.title||'Documento').join(', '):'Sin material adjunto seleccionado.',
   'Handoff a Zoho para revisión/envío. El envío final todavía no está confirmado por Xicronix.'
 ].join('\n\n');
 const payload={
   organization_id:profile.organization_id,
   institution_id:lead.institution_id||null,
   contact_id:lead.contact_id||null,
   lead_id:lead.id,
   type:'EMAIL',
   subject:'Correo preparado · '+subject,
   notes,
   occurred_at:new Date().toISOString(),
   created_by:session.user.id,
   evidence_note:'Correo preparado en Xicronix y entregado a Zoho para revisión/envío. Sin confirmación automática de envío.'
 };
 const {data:saved,error}=await sb.from('activities').insert(payload).select('*').single();
 if(!error&&saved){data.activities=data.activities||[];data.activities.unshift(saved);}
}
function smartMailFeedback(message,error=false){
 const node=$('smartMailFeedback');
 if(node){node.hidden=!message;node.textContent=message;node.className='notice'+(error?' error':'');}
 else notice(message,error);
}
function setSmartMailBusy(pending){
 if(smartMailState)smartMailState.pending=pending;
 $('smartMailContent')?.querySelectorAll('input,textarea,button').forEach(node=>{node.disabled=pending;});
 if($('smartMailSend'))$('smartMailSend').disabled=pending||!!smartMailState?.blocked;
 if($('closeSmartMail'))$('closeSmartMail').disabled=pending;
}
async function smartMailAttempt(payload){
 const storageKey='xicronix-mail-attempt:'+profile.organization_id+':'+session.user.id+':'+payload.lead_id;
 const bytes=new TextEncoder().encode(JSON.stringify(payload));
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 const fingerprint=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
 // Keep only a digest and identifiers. Never store the message or attachment contents.
 const previous=JSON.parse(sessionStorage.getItem(storageKey)||'null');
 if(previous?.fingerprint!==fingerprint&&['SENDING','UNKNOWN'].includes(previous?.status))throw new Error('PREVIOUS_SEND_UNCONFIRMED');
 const attempt=previous?.fingerprint===fingerprint&&previous.status!=='FAILED'?previous:{fingerprint,idempotency_key:crypto.randomUUID(),status:'READY'};
 if(attempt.status==='SENT')throw new Error('ALREADY_SENT');
 sessionStorage.setItem(storageKey,JSON.stringify(attempt));
 return {attempt,save(status,evidence={}){attempt.status=status;for(const key of ['outbox_id','provider_message_id'])if(typeof evidence[key]==='string'&&evidence[key].length<=200)attempt[key]=evidence[key];sessionStorage.setItem(storageKey,JSON.stringify(attempt));}};
}
async function sendSmartMailDirect(leadId){
 const lead=scopedRows('leads').find(row=>row.id===leadId);if(!lead||busy||loading||!writableFor('activities'))return;
 if(dataSource!=='live'){smartMailFeedback('La demostración no envía correos.');return;}
 const current=smartMailDraftForLead(lead,smartMailState?.requestedMailId||null);
 if(!smartMailState||smartMailState.leadId!==String(leadId)||smartMailState.sourceKey!==current.sourceKey||current.blockedReason){
  if(smartMailState)smartMailState.blocked=true;
  setSmartMailBusy(false);smartMailFeedback(current.blockedReason||'El mensaje o su asociación cambió. Cierra este borrador y revisa el caso antes de responder.',true);return;
 }
 const sourceKey=smartMailState.sourceKey,requestedMailId=smartMailState.requestedMailId,replyToInboxId=smartMailState.replyToInboxId;
 const assertReviewedSource=()=>{if(smartMailState?.leadId!==String(leadId)||smartMailState.sourceKey!==sourceKey||smartMailDraftForLead(lead,requestedMailId).sourceKey!==sourceKey)throw new Error('REPLY_CONTEXT_CHANGED');};
 const to=$('smartMailTo')?.value?.trim()||'',subject=$('smartMailSubject')?.value?.trim()||'',body=$('smartMailBody')?.value?.trim()||'';
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)||!subject||!body){smartMailFeedback('Revisa destinatario, asunto y mensaje antes de enviar.',true);return;}
 if(replyToInboxId&&to.toLowerCase()!==current.email.toLowerCase()){smartMailFeedback('El destinatario no coincide con el remitente del mensaje seleccionado. Revisa el caso antes de responder.',true);return;}
 if(body.includes('[Escribe aquí tu respuesta')){smartMailFeedback('Sustituye la indicación entre corchetes por tu respuesta antes de enviar.',true);$('smartMailBody')?.focus();return;}
 const document_ids=Array.from($('smartMailContent').querySelectorAll('.smart-material-option.selected')).map(node=>node.dataset.smartMaterial).filter(Boolean).sort();
 if(document_ids.length>10){smartMailFeedback('Selecciona como máximo 10 adjuntos, con un total de hasta 20 MiB.',true);return;}
 if(document_ids.some(id=>!(data.documents||[]).some(doc=>String(doc.id)===id&&doc.lead_id===lead.id))){smartMailFeedback('Algún adjunto ya no pertenece a este caso. Actualiza y revísalo.',true);return;}
 const labels=document_ids.map(id=>(data.documents||[]).find(doc=>String(doc.id)===id)?.title||'Documento');
 if(!window.confirm('Enviar desde info@xicronix.com a '+to+'?\nAsunto: '+subject+'\n'+(labels.length?'Adjuntos: '+labels.join(', '):'Sin adjuntos')+'\nEl caso permanecerá abierto.'))return;
 const actor=session.user.id,org=profile.organization_id;
 let tracking=null,providerStarted=false,providerConfirmed=false;
 busy=true;setSmartMailBusy(true);smartMailFeedback('Comprobando el canal de envío…');
 try{
  // Older endpoints reject this read-only payload, so they cannot silently omit attachments.
  const capabilities=await sb.functions.invoke('commercial-mail-send-v3',{body:{action:'capabilities'}});
  if(capabilities.error||capabilities.data?.contract_version!==3||capabilities.data?.attachments!==true||capabilities.data?.idempotency!==true||capabilities.data?.reply_binding!==true)throw new Error('MAIL_CHANNEL_NOT_READY');
  if(actor!==session?.user?.id||org!==profile?.organization_id)throw new Error('SESSION_CHANGED');
  assertReviewedSource();
  const sourceBytes=replyToInboxId?new TextEncoder().encode(current.sourceSnapshot):null;
  const reply_source_hash=sourceBytes?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',sourceBytes)),byte=>byte.toString(16).padStart(2,'0')).join(''):null;
  assertReviewedSource();
  const payload={lead_id:leadId,to,subject,body,document_ids,reply_to_inbox_id:replyToInboxId,reply_source_hash};
  tracking=await smartMailAttempt(payload);
  if(actor!==session?.user?.id||org!==profile?.organization_id)throw new Error('SESSION_CHANGED');
  assertReviewedSource();
  tracking.save('SENDING');providerStarted=true;smartMailFeedback('Enviando…');
  const response=await sb.functions.invoke('commercial-mail-send-v3',{body:{...payload,idempotency_key:tracking.attempt.idempotency_key}});
  let result=response.data;
  if(response.error?.context?.json){try{result=await response.error.context.json();}catch(_error){}}
  if(actor!==session?.user?.id||org!==profile?.organization_id)return;
  if(!response.error&&result?.ok&&result?.status==='SENT'&&typeof result.provider_message_id==='string'&&result.provider_message_id&&result.delivery_status==='UNCONFIRMED'&&result.reply_to_inbox_id===replyToInboxId){
   providerConfirmed=true;tracking.save('SENT',result);
   smartMailState.sent=true;smartMailDrafts.delete(smartMailState.draftKey);$('smartMailDialog').close();busy=false;
   await reload();openLeadDetails(leadId);
   const resultNode=document.createElement('section');resultNode.className='notice case-send-result';resultNode.setAttribute('role','status');
   resultNode.textContent='Correo aceptado por el proveedor y registrado. Entrega al destinatario pendiente de confirmación. El caso sigue abierto: programa el seguimiento o registra su resultado.';
   $('leadDetailContent').prepend(resultNode);notice('Correo enviado. Entrega aún no confirmada.',false,7000);
   return;
  }
  const review=result?.requires_review||['SENDING','UNKNOWN','SENT'].includes(result?.status)||!result?.error;
  if(review||!result||response.error&&!result?.error){tracking.save('UNKNOWN',result||{});const accepted=result?.provider_status==='ACCEPTED'&&result?.provider_message_id;smartMailFeedback((accepted?'El proveedor aceptó el correo, pero falta confirmar su registro. No lo reenvíes.':'No se pudo confirmar el resultado. No repitas el envío: revisa el expediente y el proveedor antes de continuar.')+(result?.outbox_id?' Referencia de revisión: '+result.outbox_id:''),true);return;}
  tracking.save(result.retry_allowed===false?'UNKNOWN':result.status==='FAILED'?'FAILED':'READY');
  const messages={reply_context_required:'El caso tiene correos pendientes de vincular a esta respuesta. No se envió ningún correo.',reply_context_not_accessible:'El mensaje seleccionado ya no está disponible en este caso. No se envió ningún correo.',reply_context_changed:'El mensaje original cambió desde que lo revisaste. No se envió: vuelve a revisar el contexto.',reply_content_unavailable:'Falta el contenido acreditado del mensaje original. No se envió ningún correo.',reply_content_incomplete:'El mensaje original está incompleto. No se envió ningún correo.',reply_thread_unavailable:'Falta la cabecera original del hilo. No se envió ningún correo.',reply_recipient_mismatch:'El destinatario no coincide con el remitente del mensaje seleccionado. No se envió ningún correo.',reply_sender_unavailable:'No hay un remitente acreditado para esta respuesta. No se envió ningún correo.',invalid_reply_context:'La referencia del mensaje no es válida. Revisa el caso; no se envió ningún correo.',invalid_attachments:'Revisa los adjuntos: solo se admiten archivos vigentes y autorizados de este caso.',attachment_too_large:'Los adjuntos superan el tamaño permitido.',unsupported_attachment_type:'El tipo de uno de los adjuntos no está permitido.',forbidden:'Tu cuenta no tiene permiso para enviar desde este caso.',provider_rejected:'El proveedor rechazó el correo. Revisa el destinatario y los adjuntos.',invalid_payload:'Revisa destinatario, asunto, mensaje y adjuntos.'};
  const attachmentError=/attachment|document_ids/.test(result.error||'');
  smartMailFeedback(messages[result.error]||(attachmentError?'No se envió el correo. Revisa que los adjuntos estén vigentes, sean de este caso y sumen como máximo 20 MiB.':result.status==='FAILED'?'El proveedor no aceptó este intento. Revisa el mensaje antes de iniciar otro envío.':'El envío no fue confirmado. Revisa el expediente antes de volver a intentarlo.'),true);
 }catch(error){
  if(actor!==session?.user?.id||org!==profile?.organization_id)return;
  if(providerConfirmed){smartMailFeedback('El proveedor aceptó el correo y quedó registrado, pero no pudimos actualizar la vista. No lo reenvíes; actualiza el expediente.',false);notice('Correo aceptado y registrado. Actualiza el expediente; no lo reenvíes.',false);}
  else if(providerStarted){try{tracking?.save('UNKNOWN');}catch(_storage){}smartMailFeedback('No se pudo confirmar el envío. Conservamos este intento para evitar duplicados. No repitas el correo hasta revisar su estado.',true);}
  else if(error.message==='REPLY_CONTEXT_CHANGED'){if(smartMailState)smartMailState.blocked=true;smartMailFeedback('El mensaje o su asociación cambió mientras se preparaba el envío. No se envió: revisa el caso.',true);}
  else if(error.message==='MAIL_CHANNEL_NOT_READY')smartMailFeedback('El canal de envío seguro aún no está habilitado. No se envió ningún correo; tu borrador se conserva.',true);
  else if(error.message==='ALREADY_SENT')smartMailFeedback('Este mensaje ya fue enviado. Revisa el expediente antes de redactar otro.',true);
  else if(error.message==='PREVIOUS_SEND_UNCONFIRMED')smartMailFeedback('Hay un envío anterior sin confirmar para este caso. Revisa su estado antes de enviar otro mensaje.',true);
  else smartMailFeedback('No se pudo preparar el envío seguro. No se envió el correo y tu borrador se conserva.',true);
 }finally{busy=false;setSmartMailBusy(false);}
}
async function openSmartMailInZoho(leadId){
 const lead=scopedRows('leads').find(row=>row.id===leadId);if(!lead)return;
 const draft=smartMailDraftForLead(lead,smartMailState?.requestedMailId||null);
 if(!smartMailState||smartMailState.sourceKey!==draft.sourceKey||draft.blockedReason){smartMailFeedback(draft.blockedReason||'El contexto cambió. Revisa el caso antes de preparar la respuesta.',true);return;}
 const body=$('smartMailBody')?.value??draft.body;
 if(!body.trim()||body.includes('[Escribe aquí tu respuesta')){smartMailFeedback('Completa y revisa la respuesta antes de prepararla en Zoho.',true);return;}
 const to=$('smartMailTo')?.value?.trim()??draft.email;
 const subject=$('smartMailSubject')?.value?.trim()??draft.subject;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)||!subject){smartMailFeedback('Revisa destinatario y asunto antes de preparar la respuesta.',true);return;}
 if(draft.inbound&&to.toLowerCase()!==draft.email.toLowerCase()){smartMailFeedback('El destinatario no coincide con el mensaje seleccionado.',true);return;}
 const selected=Array.from(document.querySelectorAll('.smart-material-option.selected')).map(button=>button.dataset.smartMaterial).filter(Boolean);
 const selectedDocs=(data.documents||[]).filter(row=>selected.includes(String(row.id)));
 const packageText=['Para: '+to,'Asunto: '+subject,'',body,selectedDocs.length?'\nMaterial seleccionado:\n'+selectedDocs.map(row=>'- '+(row.title||'Documento')).join('\n'):''].join('\n');
 const actor=session?.user?.id,org=profile?.organization_id,sourceKey=draft.sourceKey;
 const sameReview=()=>actor===session?.user?.id&&org===profile?.organization_id&&smartMailState?.sourceKey===sourceKey&&smartMailDraftForLead(lead,smartMailState?.requestedMailId||null).sourceKey===sourceKey;
 try{await navigator.clipboard.writeText(packageText);}catch(_error){}
 if(!sameReview())return;
 await rememberSmartMailHandoff(lead,draft,to,subject,body,selectedDocs);
 if(!sameReview())return;
 const href=draft.thread?zohoMailMessageHref(draft.thread):zohoMailComposeHref({contact_email:to,institution_name:draft.institution?.name||lead.title});
 window.open(href,'_blank','noopener');
 notice(selectedDocs.length?'Zoho abierto. Hay '+selectedDocs.length+' material(es) seleccionado(s) en Xicronix para este envío.':'Zoho abierto para revisar y enviar.',false,7000);
}
function radarMailHref(row){return zohoMailComposeHref(row);}
function openLeadFromRadar(signalId){
 const row=(data.radar||[]).find(item=>item.id===signalId);
 if(!row)return;
 if(row.lead_id){openLeadDetails(row.lead_id);return;}
 if(!writableFor('leads'))return;
 openEditor('leads',null,{
   title:(row.institution_name||'Prospecto Radar')+' · Radar',
   institution_id:row.institution_id||'',
   contact_id:'',
   source:'OTHER',
   status:'NEW',
   estimated_value:Number(row.estimated_value)||0,
   score:Math.round(Number(row.weighted_score)||0),
   owner_user_id:currentActor()
 });
}

function renderFirstSaleReview(rows){
 const review=firstSaleReview(rows);
 return '<section class="radar-intro panel" aria-label="Primera venta · revisión experimental"><div><p class="eyebrow">PRIMERA VENTA · OMEGA / A.02 · EXPERIMENTAL</p><h2>Hasta cinco investigaciones prioritarias</h2><p>Hipótesis de oferta, no demanda confirmada. El perfil operativo privado aún requiere validación; no autoriza cotizaciones, pedidos ni desembolsos. Puntuación Radar original conservada.</p>'+
 (review.length?'<ol>'+review.map(r=>'<li><strong>'+esc(r.name)+'</strong> · '+esc(r.city)+' · Radar '+esc(r.score??'—')+'<br>'+esc(r.offer?.label||'Oferta por investigar')+' · '+esc(r.status==='REVALIDATE'?'Revalidar':'Revisión de descubrimiento')+'<br>'+esc(r.nextAction)+'</li>').join('')+'</ol>':'<p>No hay señales abiertas para revisión.</p>')+
 '<p><small>Revisión calculada al abrir o actualizar Radar. No envía mensajes ni modifica registros.</small></p></div></section>';
}
function renderRadarRecords(){
 $('recordContext').hidden=true;$('sellerSummary').hidden=true;
 $('importBtn').hidden=true;$('importHelp').hidden=true;
 const search=normalize($('search').value),filter=$('filter').value;
 const all=(scopedRows('radar')||[]).filter(row=>(!filter||row.classification===filter)&&(!search||normalize([
  row.institution_name,row.city,row.region,row.signal_summary,row.decision_maker_name,row.decision_maker_title,
  row.contact_email,row.contact_phone,row.next_action,row.principal_risk,row.competitor_or_supplier
 ].filter(Boolean).join(' ')).includes(search)));
 const rows=all.slice().sort((a,b)=>
  Number(a.classification_priority||99)-Number(b.classification_priority||99)||
  Number(a.geographic_priority||99)-Number(b.geographic_priority||99)||
  Number(b.weighted_score||0)-Number(a.weighted_score||0)||
  String(b.created_at||'').localeCompare(String(a.created_at||'')));
 const max=Math.max(1,Math.ceil(rows.length/size));pageIndex=Math.min(pageIndex,max-1);
 $('recordCount').textContent=failures.radar?'Información no disponible':rows.length+' señales calificadas';
 $('exportBtn').disabled=!!failures.radar||!rows.length;
 $('pageNumber').textContent='Página '+(pageIndex+1)+' de '+max;$('previous').disabled=pageIndex===0;$('next').disabled=pageIndex+1>=max;
 if(failures.radar){$('recordList').innerHTML='<div class="panel empty">No pudimos cargar el Radar Comercial. Pulsa Actualizar para reintentar.</div>';return;}
 if(!rows.length){$('recordList').innerHTML='<section class="radar-hero panel"><div><p class="eyebrow">A009 / RADAR COMERCIAL</p><h2>No hay oportunidades que superen el filtro actual.</h2><p>Esto es correcto: el Radar prioriza precisión y evidencia antes que volumen.</p></div></section>';return;}
 const pageRows=rows.slice(pageIndex*size,(pageIndex+1)*size);
 const openRows=rows.filter(radarOpenEvidence);
 const critical=openRows.filter(row=>row.classification==='CRITICAL').length;
 const high=openRows.filter(row=>row.classification==='HIGH').length;
 const potential=openRows.filter(row=>row.classification==='POTENTIAL').length;
 const observe=openRows.filter(row=>row.classification==='OBSERVE').length;
 const metrics='<section class="radar-metrics"><article><b>'+critical+'</b><span>Críticas</span></article><article><b>'+high+'</b><span>Alta prioridad</span></article><article><b>'+potential+'</b><span>Potenciales</span></article><article><b>'+observe+'</b><span>Observación</span></article></section>';
 const cards=pageRows.map(row=>{
  const source=safeExternalUrl(row.source_url);
  const contact=[row.decision_maker_name,row.decision_maker_title].filter(Boolean).join(' · ')||'Decisor por identificar';
  const channels=[row.contact_email,row.contact_phone,row.contact_whatsapp].filter(Boolean).join(' · ')||'Contacto por investigar';
  const lab={EXISTING:'Laboratorio existente',PLANNED:'Laboratorio proyectado',NONE:'Sin laboratorio',UNKNOWN:'Laboratorio por verificar'}[row.lab_status]||row.lab_status;
  const budget={CONFIRMED:'Presupuesto confirmado',PROBABLE:'Presupuesto probable',UNKNOWN:'Presupuesto por verificar',NONE:'Sin presupuesto'}[row.budget_status]||row.budget_status;
  const cls=String(row.classification||'OBSERVE').toLowerCase();
  return '<article class="radar-card '+cls+'">'+
   '<header><div><span class="radar-class">'+esc(enums.radarClass[row.classification]||row.classification)+'</span><h3>'+esc(row.institution_name)+'</h3><p>'+esc([row.city,row.region].filter(Boolean).join(' · ')||'Ubicación por verificar')+'</p></div><div class="radar-score"><b>'+Number(row.weighted_score||0)+'</b><span>/100</span></div></header>'+
   '<div class="radar-score-track"><i style="width:'+Math.max(0,Math.min(100,Number(row.weighted_score||0)))+'%"></i></div>'+
   '<p class="radar-summary">'+esc(row.signal_summary||'Señal comercial en investigación')+'</p>'+
   '<div class="radar-facts"><span><b>Laboratorio</b>'+esc(lab)+'</span><span><b>Ticket</b>'+esc(money(row.estimated_value))+'</span><span><b>Presupuesto</b>'+esc(budget)+'</span><span><b>Timing</b>'+esc(row.signal_date||'Por verificar')+'</span></div>'+
   '<div class="radar-contact"><p><b>Decisor:</b> '+esc(contact)+'</p><p><b>Contacto:</b> '+esc(channels)+'</p></div>'+
   '<div class="radar-quick-actions">'+
    (row.contact_phone?'<a class="radar-action-button primary" href="'+esc(radarPhoneHref(row.contact_phone))+'">Llamar</a>':'')+
    (row.contact_email?'<a class="radar-action-button" href="'+esc(radarMailHref(row))+'">Correo Zoho</a>':'')+
    '<button type="button" class="radar-action-button" data-case-whatsapp-radar="'+esc(row.id)+'">WhatsApp</button>'+
    (row.lead_id?'<button type="button" class="radar-action-button" data-radar-lead="'+row.id+'">Abrir prospecto</button>':['RESOLVED','DISCARDED'].includes(radarState(row))?'':row.actionable&&radarOpenEvidence(row)&&recentCommercialEvidence(row.last_verified_at)?'<button type="button" class="radar-action-button primary" data-radar-promote="'+row.id+'">Promover a CRM</button>':'<button type="button" class="radar-action-button" data-radar-lead="'+row.id+'">Preparar prospecto</button>')+
    (row.lead_id&&writableFor('activities')?'<button type="button" class="radar-action-button" data-radar-activity="'+row.lead_id+'">Registrar acción</button>':'')+
   '</div>'+
   (radarOpenEvidence(row)&&row.actionable&&!recentCommercialEvidence(row.last_verified_at)?'<p class="radar-summary">'+esc(revalidateProspectNote)+'</p>':'')+
   renderRadarLifecycle(row,canManageRadar())+
   '<div class="radar-action"><p><b>Siguiente acción:</b> '+esc(row.next_action||'Continuar investigación remota')+'</p><p><b>Riesgo:</b> '+esc(row.principal_risk||'Sin riesgo principal registrado')+'</p></div>'+
   '<footer><span>'+esc(row.competitor_or_supplier?'Proveedor/competencia: '+row.competitor_or_supplier:'Proveedor actual: no identificado')+'</span>'+
   (source?'<a href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">Ver evidencia ↗</a>':'<span>Fuente pendiente</span>')+
   (row.lead_id?'<span class="radar-linked">Lead vinculado</span>':'')+'</footer>'+
  '</article>';
 }).join('');
 $('recordList').innerHTML=renderFirstSaleReview(scopedRows('radar')||[])+metrics+'<section class="radar-intro panel"><div><p class="eyebrow">RADAR COMERCIAL XICRONIX</p><h2>Oportunidades filtradas para actuar con menos fricción.</h2><p>Orden: clasificación → Lima/proximidad operativa → score. Una señal no se convierte automáticamente en lead.</p></div></section><section class="radar-grid">'+cards+'</section>';
}


function base64UrlToUint8Array(value){
 const padding='='.repeat((4-value.length%4)%4);
 const base64=(value+padding).replace(/-/g,'+').replace(/_/g,'/');
 const raw=atob(base64);return Uint8Array.from([...raw].map(char=>char.charCodeAt(0)));
}
async function enableCriticalPush(){
 if(!session||!profile||!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
  notice('Este navegador no permite alertas push.',true);return;
 }
 try{
  const permission=await Notification.requestPermission();
  if(permission!=='granted'){notice('Las alertas no se activaron porque el permiso de notificaciones no fue concedido.',true);renderNow();return;}
  const registration=await navigator.serviceWorker.ready;
  let subscription=await registration.pushManager.getSubscription();
  if(!subscription){
   const {data:cfg,error:cfgError}=await sb.from('commercial_push_config').select('vapid_public_key').eq('organization_id',profile.organization_id).maybeSingle();
   if(cfgError||!cfg?.vapid_public_key)throw cfgError||new Error('push_config_missing');
   subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:base64UrlToUint8Array(cfg.vapid_public_key)});
  }
  const json=subscription.toJSON();
  const payload={
   organization_id:profile.organization_id,user_id:session.user.id,endpoint:subscription.endpoint,
   p256dh:json.keys?.p256dh,auth:json.keys?.auth,user_agent:navigator.userAgent,
   enabled:true,last_seen_at:new Date().toISOString(),updated_at:new Date().toISOString()
  };
  if(!payload.p256dh||!payload.auth)throw new Error('subscription_keys_missing');
  const {error}=await sb.from('commercial_push_subscriptions').upsert(payload,{onConflict:'endpoint'});
  if(error)throw error;
  criticalPushState='active';
  notice('Alertas críticas activadas en este celular.');
  renderNow();
 }catch(error){
  criticalPushState='inactive';
  notice('No se pudieron activar las alertas críticas: '+errorText(error),true);
  renderNow();
 }
}

async function refreshCriticalPushState(){
 if(!session||!profile||!sb||!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
  criticalPushState='unsupported';return;
 }
 if(Notification.permission!=='granted'){
  criticalPushState='inactive';return;
 }
 try{
  const registration=await navigator.serviceWorker.ready;
  const subscription=await registration.pushManager.getSubscription();
  if(!subscription){criticalPushState='inactive';return;}
  const {data:stored,error}=await sb.from('commercial_push_subscriptions').select('endpoint,enabled').eq('endpoint',subscription.endpoint).maybeSingle();
  criticalPushState=!error&&stored?.enabled?'active':'inactive';
 }catch(_error){criticalPushState='inactive';}
}

function openNowDestination(target,filterValue='',searchValue=''){
 navigate(target);
 if(page!==target)return;
 if(filterValue&&$('filter'))$('filter').value=filterValue;
 if(searchValue&&$('search'))$('search').value=searchValue;
 render();
}

function renderNow(){
 $('recordContext').hidden=true;$('sellerSummary').hidden=true;$('importBtn').hidden=true;$('importHelp').hidden=true;$('exportBtn').disabled=true;
 const radar=(data.radar||[]).slice().sort((a,b)=>Number(a.classification_priority||99)-Number(b.classification_priority||99)||Number(b.weighted_score||0)-Number(a.weighted_score||0));
 const critical=radar.filter(row=>row.classification==='CRITICAL'),high=radar.filter(row=>row.classification==='HIGH'),potential=radar.filter(row=>row.classification==='POTENTIAL');
 const openTasks=(data.tasks||[]).filter(isCommercialTask).filter(row=>!['COMPLETED','CANCELLED'].includes(row.status));
 const newMail=(data.mail||[]).filter(row=>row.status==='NEW').sort((a,b)=>String(b.received_at||b.created_at||'').localeCompare(String(a.received_at||a.created_at||'')));
 const now=Date.now(),todayEnd=new Date();todayEnd.setHours(23,59,59,999);
 const dueToday=openTasks.filter(row=>row.due_at&&Date.parse(row.due_at)<=todayEnd.getTime()).length;
 const openOpps=(data.opportunities||[]).filter(row=>!['WON','LOST'].includes(row.stage));
 const pipeline=openOpps.reduce((sum,row)=>sum+(Number(row.value)||0),0);
 const focus=critical[0]||high[0]||potential[0]||null;
 const lastRadar=radar.map(row=>Date.parse(row.last_verified_at||row.updated_at||row.created_at)).filter(Number.isFinite).sort((a,b)=>b-a)[0];
 const standalone=window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone===true;
 const status=critical.length?'ALERTA CRÍTICA':high.length?'ATENCIÓN':'ESTABLE';
 const statusClass=critical.length?'critical':high.length?'high':'stable';
 const install=standalone?'<span class="now-installed">Instalado en este dispositivo</span>':deferredInstallPrompt?'<button id="installAppBtn" class="primary">Instalar Xicronix en este celular</button>':'<small>Para tenerlo como icono: menú del navegador → Añadir a pantalla de inicio / Instalar app.</small>';
 const pushSupported=('Notification' in window)&&('serviceWorker' in navigator)&&('PushManager' in window);
 if(pushSupported&&criticalPushState==='unknown')refreshCriticalPushState().then(()=>{if(page==='now')renderNow();});
 const pushBlock=pushSupported
  ?(criticalPushState==='active'
    ?'<button id="criticalPushBtn" class="now-alert-button enabled">Alertas críticas activadas</button><small>Suscripción verificada en Xicronix. Solo se enviarán cuando una señal entre en CRITICAL.</small>'
    :'<button id="criticalPushBtn" class="now-alert-button">Activar alertas críticas</button><small>'+(Notification.permission==='granted'?'El permiso del teléfono ya está concedido; falta registrar este dispositivo.':'El teléfono pedirá permiso una sola vez.')+'</small>')
  :'<small>Este navegador no admite alertas push.</small>';
 $('recordCount').textContent='Resumen móvil · datos reales del CRM';
 $('pageNumber').textContent='';$('previous').disabled=true;$('next').disabled=true;
 $('recordList').innerHTML=
 '<button type="button" class="now-status now-nav-card '+statusClass+'" data-now-target="radar" data-now-filter="'+(critical.length?'CRITICAL':high.length?'HIGH':'')+'"><div><p class="eyebrow">XICRONIX AHORA</p><h2>'+status+'</h2><p>'+(critical.length?'Hay una señal comercial que merece atención inmediata.':high.length?'Hay oportunidades de alta prioridad para revisar.':'No hay alertas comerciales críticas en este momento.')+'</p></div><div class="now-pulse"><i></i><span>Radar activo</span></div></button>'+
 '<section class="now-kpis"><button type="button" class="now-kpi-card" data-now-target="radar" data-now-filter="CRITICAL"><b>'+critical.length+'</b><span>Críticos</span><small>Ver Radar</small></button><button type="button" class="now-kpi-card" data-now-target="radar" data-now-filter="HIGH"><b>'+high.length+'</b><span>Alta prioridad</span><small>Ver Radar</small></button><button type="button" class="now-kpi-card" data-now-target="radar" data-now-filter="POTENTIAL"><b>'+potential.length+'</b><span>Potenciales</span><small>Ver Radar</small></button><button type="button" class="now-kpi-card" data-now-target="tasks"><b>'+dueToday+'</b><span>Acciones hoy</span><small>Ver tareas</small></button></section>'+
 '<section class="now-mail-strip"><button type="button" class="panel now-mail-card now-nav-card" data-now-target="mail"><div><p class="eyebrow">CORREO ZOHO</p><h3>'+newMail.length+' nuevos</h3><p>'+(newMail[0]?esc(newMail[0].subject||'(Sin asunto)'):'Sin correos pendientes de revisar')+'</p></div><span>Ver correo →</span></button></section>'+ 
 '<section class="now-grid"><button type="button" class="panel now-focus now-nav-card" data-now-target="radar" data-now-filter="'+esc(focus?.classification||'')+'" data-now-search="'+esc(focus?.institution_name||'')+'"><p class="eyebrow">LO MÁS IMPORTANTE</p>'+(focus?'<h3>'+esc(focus.institution_name)+'</h3><div class="now-score">'+Number(focus.weighted_score||0)+'/100 · '+esc(enums.radarClass[focus.classification]||focus.classification)+'</div><p>'+esc(focus.signal_summary||'Señal comercial en investigación')+'</p><p><b>Siguiente:</b> '+esc(focus.next_action||'Continuar investigación remota')+'</p>':'<h3>Sin alertas prioritarias</h3><p>El Radar seguirá filtrando oportunidades sin llenarte de ruido.</p>')+'</button>'+
 '<article class="panel now-business"><p class="eyebrow">OPERACIÓN</p><div><span><b>'+openTasks.length+'</b>Tareas abiertas</span><span><b>'+openOpps.length+'</b>Oportunidades abiertas</span><span><b>'+money(pipeline)+'</b>Pipeline registrado</span></div></article></section>'+
 '<section class="panel now-update"><div><p class="eyebrow">ÚLTIMA LECTURA DEL RADAR</p><h3>'+(lastRadar?esc(date(new Date(lastRadar).toISOString())):'Sin verificación registrada')+'</h3><p>Abre “Radar Comercial” para ver la evidencia y los contactos de cada institución.</p></div><div class="now-install">'+install+'</div></section><section class="panel now-alerts"><div><p class="eyebrow">ALERTAS DE PROSPECTOS</p><h3>Interrupciones solo cuando valga la pena.</h3><p>Una notificación se dispara únicamente cuando una señal entra en CRITICAL.</p></div><div class="now-alert-control">'+pushBlock+'</div></section>';
 const button=$('installAppBtn');if(button)button.onclick=async()=>{if(!deferredInstallPrompt)return;deferredInstallPrompt.prompt();await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;renderNow();};
 const pushButton=$('criticalPushBtn');if(pushButton)pushButton.onclick=enableCriticalPush;
 document.querySelectorAll('[data-now-target]').forEach(card=>{card.onclick=()=>openNowDestination(card.dataset.nowTarget,card.dataset.nowFilter||'',card.dataset.nowSearch||'');});
}

function taskLinkedLead(row){
 return row?.lead_id ? scopedRows('leads').find(item=>item.id===row.lead_id) : null;
}
function taskLinkedContact(row){
 const lead=taskLinkedLead(row);
 const contactId=row?.contact_id||lead?.contact_id;
 return contactId ? scopedRows('contacts').find(item=>item.id===contactId) : null;
}
function taskLinkedInstitution(row){
 const lead=taskLinkedLead(row);
 const institutionId=row?.institution_id||lead?.institution_id;
 return institutionId ? scopedRows('institutions').find(item=>item.id===institutionId) : null;
}
function taskModuleTarget(row){
 const title=String(row?.title||'').toUpperCase();
 if(title.includes('[CX-04]')||title.includes('[CX-06]'))return {page:'meetings',label:'Abrir agenda'};
 if(title.includes('[CX-05]')||title.includes('[CX-08]'))return {page:'activities',label:'Abrir movimientos'};
 if(title.includes('[CX-09]'))return {page:'documents',label:'Abrir documentos'};
 if(title.includes('[CX-11]'))return {page:'opportunities',label:'Abrir oportunidades'};
 if(title.includes('[CX-10]'))return {page:'tasks',label:'Ver tareas'};
 if(title.includes('[CX-12]'))return {page:'now',label:'Abrir Xicronix Ahora'};
 if(title.includes('[CX-02]')||title.includes('[CX-03]')||title.includes('[CX-07]'))return {page:'leads',label:'Abrir prospectos'};
 return {page:'tasks',label:'Abrir tarea'};
}
function phoneHref(value){
 const digits=String(value||'').replace(/\D/g,'');
 return digits ? 'tel:+'+(digits.startsWith('51')?digits:'51'+digits) : '';
}
function whatsappHref(value){
 const digits=String(value||'').replace(/\D/g,'');
 return digits ? 'https://wa.me/'+(digits.startsWith('51')?digits:'51'+digits) : '';
}
function mailHref(value){
 return value ? 'mailto:'+String(value).trim() : '';
}
async function completeTaskQuick(id){
 if(!writableFor('tasks')||busy||loading)return;
 const row=scopedRows('tasks').find(item=>item.id===id);
 if(!row||['COMPLETED','CANCELLED'].includes(row.status))return;
 if(!window.confirm('¿Marcar esta tarea como completada?'))return;
 busy=true;notice('Completando tarea…');
 try{
  if(dataSource==='demo'){
   mutateDemo(demoData,'tasks','update',{...row,status:'COMPLETED',updated_at:new Date().toISOString()},{id,userId:currentActor(),org:profile.organization_id});
   persistDemo();loadDemo();notice(demoSavedMessage());
  }else{
   const {error}=await sb.from(databaseTable('tasks')).update({status:'COMPLETED',updated_at:new Date().toISOString()}).eq('id',id).eq('organization_id',profile.organization_id);
   if(error)throw error;
   busy=false;await reload();notice('Tarea completada.');
  }
 }catch(error){notice(errorText(error),true);}
 finally{busy=false;render();}
}
function openTaskModule(row){
 const target=taskModuleTarget(row);
 if(target.page==='tasks'){openEditor('tasks',row.id);return;}
 navigate(target.page);
}
function renderTaskCards(rows){
 const canEdit=writableFor('tasks');
 return '<section class="task-mobile-list">'+rows.map(row=>{
  const lead=taskLinkedLead(row),contact=taskLinkedContact(row),institution=taskLinkedInstitution(row);
  const urgency=taskUrgency(row,Date.now());
  const moduleTarget=taskModuleTarget(row);
  const overdue=urgency.band==='OVERDUE';
  const done=['COMPLETED','CANCELLED'].includes(row.status);
  const phone=phoneHref(contact?.phone),wa=whatsappHref(contact?.phone),email=mailHref(contact?.email);
  const primary=lead?'<button type="button" class="primary" data-task-lead="'+lead.id+'">Abrir prospecto</button>':'<button type="button" class="primary" data-task-module="'+row.id+'">'+esc(moduleTarget.label)+'</button>';
  const respond=lead&&canEdit?'<button type="button" data-task-response="'+lead.id+'">Registrar respuesta</button>':'';
  const contactActions=(phone?'<a class="task-link-button" href="'+esc(phone)+'">Llamar</a>':'')+'<button type="button" class="task-link-button" data-case-whatsapp-task="'+esc(row.id)+'">WhatsApp</button>'+(email?'<a class="task-link-button" href="'+esc(email)+'">Correo</a>':'');
  const complete=!done&&canEdit?'<button type="button" class="task-complete" data-task-complete="'+row.id+'">Completar</button>':'';
  return '<article class="task-mobile-card '+(overdue?'overdue ':'')+(done?'done':'')+'">'+
   '<header><div><span class="task-mobile-priority">'+esc(enums.priority[row.priority]||row.priority||'Sin prioridad')+'</span><h3>'+esc(row.title||'Tarea')+'</h3></div><span class="badge '+(overdue?'warn':done?'success':'')+'">'+esc(enums.taskStatus[row.status]||row.status)+'</span></header>'+
   '<div class="task-mobile-meta"><span><b>'+esc(urgency.label)+'</b>'+(urgency.hasDate?' · '+esc(date(row.due_at)):' · Sin fecha límite')+'</span>'+(institution?'<span>'+esc(institution.name)+'</span>':'')+(contact?'<span>'+esc(nameOf(contact))+'</span>':'')+'</div>'+
   (row.notes?'<p class="task-mobile-notes">'+esc(row.notes)+'</p>':'')+
   '<div class="task-mobile-actions">'+primary+respond+contactActions+complete+'<button type="button" data-edit="'+row.id+'" data-table="tasks">'+(canEdit?'Editar':'Ver')+'</button></div>'+
  '</article>';
 }).join('')+'</section>';
}
function renderTaskRecords(){
 $('recordContext').hidden=true;$('sellerSummary').hidden=canViewDashboard();
 $('sellerSummary').innerHTML=renderTaskPrioritySummary();
 $('importBtn').hidden=false;$('importHelp').hidden=false;
 const rows=filtered(),max=Math.max(1,Math.ceil(rows.length/size));pageIndex=Math.min(pageIndex,max-1);
 $('recordCount').textContent=failures.tasks?'Información no disponible':rows.length+' tareas';
 $('exportBtn').disabled=!!failures.tasks||!rows.length;
 $('pageNumber').textContent='Página '+(pageIndex+1)+' de '+max;$('previous').disabled=pageIndex===0;$('next').disabled=pageIndex+1>=max;
 if(failures.tasks){$('recordList').innerHTML='<div class="panel empty">No pudimos cargar las tareas. Pulsa Actualizar.</div>';return;}
 if(!rows.length){$('recordList').innerHTML='<div class="panel empty">'+($('search').value||$('filter').value?'No hay tareas con ese filtro.':'No hay tareas registradas.')+'</div>';return;}
 const pageRows=rows.slice(pageIndex*size,(pageIndex+1)*size);
 $('recordList').innerHTML=renderTaskCards(pageRows);
}


function zohoWebhookUrl(){
 if(!mailWebhookConfig?.setup_token||!profile?.organization_id)return '';
 return 'https://qzfprdhmcaucqcdqgqiz.supabase.co/functions/v1/zoho-mail-webhook?org='+encodeURIComponent(profile.organization_id)+'&token='+encodeURIComponent(mailWebhookConfig.setup_token);
}
async function copyZohoWebhookUrl(){
 const value=zohoWebhookUrl();if(!value)return;
 try{await navigator.clipboard.writeText(value);notice('URL del webhook copiada.');}
 catch(_error){notice('No se pudo copiar automáticamente. Mantén pulsada la URL para copiarla.',true);}
}
async function markMailReviewed(id){
 if(!profile||busy||loading)return;
 const row=(data.mail||[]).find(item=>item.id===id);if(!row||row.status!=='NEW')return;
 busy=true;notice('Marcando correo como revisado…');
 try{
   const {error}=await sb.from('commercial_mail_inbox').update({status:'REVIEWED',updated_at:new Date().toISOString()}).eq('id',id).eq('organization_id',profile.organization_id);
   if(error)throw error;
   busy=false;await reload();notice('Correo marcado como revisado.');
 }catch(error){notice(errorText(error),true);}
 finally{busy=false;render();}
}
function renderMailRecords(){
 $('recordContext').hidden=true;$('sellerSummary').hidden=true;$('importBtn').hidden=true;$('importHelp').hidden=true;
 const search=normalize($('search').value),filter=$('filter').value;
 const rows=(data.mail||[]).filter(row=>(!filter||row.status===filter)&&(!search||normalize([row.subject,row.from_address,row.sender_name,row.to_address,row.classification].filter(Boolean).join(' ')).includes(search)))
   .sort((a,b)=>String(b.received_at||b.created_at||'').localeCompare(String(a.received_at||a.created_at||'')));
 $('recordCount').textContent=failures.mail?'Información no disponible':rows.length+' correos';
 $('exportBtn').disabled=true;$('pageNumber').textContent='';$('previous').disabled=true;$('next').disabled=true;
 if(failures.mail){$('recordList').innerHTML='<div class="panel empty">No pudimos cargar el correo. Pulsa Actualizar.</div>';return;}
 const hook=zohoWebhookUrl();
 const setup=mailWebhookConfig?.status==='ACTIVE'
   ?'<div class="mail-connection active"><b>Zoho Mail conectado</b><span>Último webhook: '+esc(mailWebhookConfig.last_webhook_at?date(mailWebhookConfig.last_webhook_at):'aún sin correos')+'</span></div>'
   :'<div class="mail-setup panel"><p class="eyebrow">CONEXIÓN PENDIENTE</p><h2>Conecta Zoho Mail una sola vez</h2><p>En Zoho Mail: Configuración → Integraciones → Developer Space → Outgoing Webhooks → Mail. Usa “Limited Data List” para compartir solo asunto, remitente, destinatario y hora.</p>'+(hook?'<div class="mail-webhook-url">'+esc(hook)+'</div><button type="button" class="primary" data-copy-zoho-webhook>Copiar URL del webhook</button>':'')+'</div>';
 const cards=rows.length?'<section class="mail-list">'+rows.map(row=>{
   const linked=row.lead_id?'<button type="button" class="primary" data-mail-lead="'+row.lead_id+'">Abrir prospecto</button>':'';
   const reply=row.from_address?'<a class="task-link-button" href="'+esc(zohoMailMessageHref(row)||zohoMailComposeHref({contact_email:row.from_address,institution_name:row.subject||'Contacto comercial'}))+'" target="_blank" rel="noopener">Leer / responder en Zoho</a>':'';
   const reviewed=row.status==='NEW'?'<button type="button" data-mail-reviewed="'+row.id+'">Marcar revisado</button>':'';
   return '<article class="mail-card '+(row.status==='NEW'?'new':'')+'"><header><div><span class="mail-from">'+esc(row.sender_name||row.from_address||'Remitente desconocido')+'</span><h3>'+esc(row.subject||'(Sin asunto)')+'</h3></div><span class="badge '+(row.priority==='HIGH'||row.priority==='CRITICAL'?'warn':'')+'">'+esc(enums.mailPriority[row.priority]||row.priority)+'</span></header><p class="mail-meta">'+esc(row.from_address||'')+' · '+esc(date(row.received_at||row.created_at))+'</p>'+(row.summary?'<p class="mail-summary">'+esc(row.summary)+'</p>':'')+'<div class="mail-actions">'+linked+reply+reviewed+'</div></article>';
 }).join('')+'</section>':'<div class="panel empty">Todavía no hay correos recibidos desde Zoho Mail.</div>';
 $('recordList').innerHTML=setup+cards;
}

function renderLeadCards(rows){
 return '<section class="lead-mobile-list">'+rows.map(row=>{
  const institution=(data.institutions||[]).find(item=>item.id===row.institution_id);
  const contact=(data.contacts||[]).find(item=>item.id===row.contact_id);
  const activities=(data.activities||[]).filter(item=>item.lead_id===row.id).sort((a,b)=>String(b.occurred_at||'').localeCompare(String(a.occurred_at||'')));
  const latest=activities[0]||null;
  const need=activities.find(item=>item.need_summary)?.need_summary||'Necesidad aún no precisada.';
  const evidence=activities.find(item=>item.evidence_note)?.evidence_note||'Sin evidencia comercial explícita.';
  const score=(data.scores||[]).find(item=>item.lead_id===row.id);
  const potential=score?Math.max(0,Math.min(100,Number(score.total_score)||0)):null;
  const maturity=Math.max(0,Math.min(100,Number(row.maturity_percent)||0));
  const next=row.next_action||'Definir siguiente acción';
  const overdue=row.next_action_date&&Date.parse(row.next_action_date)<Date.now();
  const phone=String(contact?.phone||institution?.phone||'').trim();
  const email=String(contact?.email||institution?.email||'').trim();
  const mailRow={contact_email:email,institution_name:institution?.name||row.title||'Prospecto'};
  return '<article class="lead-mobile-card '+(overdue?'overdue':'')+'">'+
   '<header><div><span class="lead-mobile-kicker">PROSPECTO</span><h3>'+esc(institution?.name||row.title||'Prospecto')+'</h3><small>'+esc(contact?nameOf(contact):'Contacto decisor pendiente')+'</small></div><span class="badge '+(overdue?'warn':'')+'">'+esc(enums.status[row.status]||row.status)+'</span></header>'+
   '<div class="lead-mobile-story"><p><b>Problema</b><span>'+esc(need)+'</span></p><p><b>Evidencia</b><span>'+esc(evidence)+'</span></p></div>'+
   '<div class="lead-mobile-scores"><span><b>'+maturity+'%</b><small>Madurez</small></span><span><b>'+(potential===null?'—':potential+'%')+'</b><small>Potencial</small></span><span><b>'+esc(row.estimated_value?money(row.estimated_value):'—')+'</b><small>Valor</small></span></div>'+
   '<p class="lead-mobile-next"><b>Siguiente:</b> '+esc(next)+(row.next_action_date?' · '+esc(date(row.next_action_date)):'')+'</p>'+
   '<div class="lead-mobile-actions lead-mobile-quick-actions">'+
    (phone?'<a class="lead-quick-action primary" href="'+esc(radarPhoneHref(phone))+'">Llamar</a>':'')+
    (email?'<button type="button" class="lead-quick-action" data-smart-mail="'+row.id+'">Correo Zoho</button>':'')+
    '<button type="button" class="lead-quick-action" data-case-whatsapp-lead="'+esc(row.id)+'">WhatsApp</button>'+
    '<button type="button" class="lead-open-compact" data-lead-detail="'+row.id+'">Abrir expediente</button>'+
   '</div>'+
  '</article>';
 }).join('')+'</section>';
}


function prospectBucketMeta(row){
 const map={
  ACTION_NOW:{label:'Acción ahora',cls:'success'},
  RESEARCH_FIRST:{label:'Investigar primero',cls:'warn'},
  STRATEGIC_WATCH:{label:'Vigilancia estratégica',cls:'active'},
  MONITOR:{label:'Monitorear',cls:''},
  REVALIDATE:{label:'Revalidar',cls:'warn'}
 };
 return map[row.operating_bucket]||{label:row.operating_bucket||'Sin clasificar',cls:''};
}
function prospectEconomicLabel(row){
 if(row.monthly_gross_revenue_estimate_pen!=null)return money(Number(row.monthly_gross_revenue_estimate_pen))+'/mes estimado';
 if(row.student_count!=null)return Number(row.student_count).toLocaleString('es-PE')+' alumnos';
 return 'Sin perfil económico completo';
}
function renderPotentialProspects(){
 $('recordContext').hidden=true;$('sellerSummary').hidden=true;$('importBtn').hidden=true;$('importHelp').hidden=true;
 const all=liveProspectRows();
 const freshness=intelligenceFreshness();
 const search=normalize($('search').value),filter=$('filter').value;
 const dashboardMatch=row=>prospectDashboardFilter==='ACTION_NOW'?row.operating_bucket==='ACTION_NOW':prospectDashboardFilter==='REVIEW'?['RESEARCH_FIRST','REVALIDATE'].includes(row.operating_bucket):true;
 const rows=all.filter(row=>dashboardMatch(row)&&(!filter||row.operating_bucket===filter)&&(!search||normalize([row.name,row.ruc,row.city,row.district,row.department,row.market_segment_proxy,row.procurement_model].filter(Boolean).join(' ')).includes(search)))
   .sort((a,b)=>{
     const rank={ACTION_NOW:5,RESEARCH_FIRST:4,STRATEGIC_WATCH:3,REVALIDATE:2,MONITOR:1};
     return (rank[b.operating_bucket]||0)-(rank[a.operating_bucket]||0)||Number(b.xwin_score||0)-Number(a.xwin_score||0)||Number(b.xpps_score||0)-Number(a.xpps_score||0);
   });
 const counts=Object.fromEntries(['ACTION_NOW','RESEARCH_FIRST','STRATEGIC_WATCH','MONITOR','REVALIDATE'].map(key=>[key,all.filter(r=>r.operating_bucket===key).length]));
 $('recordCount').innerHTML='<section class="prospect-command-center"><div class="prospect-command-head"><div><small>PROSPECT INTELLIGENCE · SNAPSHOT CONSOLIDADO</small><h3>Qué merece atención y por qué</h3><p>'+(freshness.snapshotFresh?'Prospect Intelligence vigente.':'Snapshot PI desactualizado; se complementa con señales Radar verificadas sin inventar XWIN.')+' Convertir un candidato en lead sigue siendo una acción trazable.</p></div><div class="prospect-sync-actions"><span>'+all.length+' candidatos · '+(freshness.snapshotLatest?'PI '+new Date(freshness.snapshotLatest).toLocaleDateString('es-PE',{day:'2-digit',month:'short'}):'PI sin fecha')+' · '+(liveIntelligenceLastSync?'sync '+new Date(liveIntelligenceLastSync).toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit'}):'sincronizando')+'</span><button type="button" id="refreshIntelligenceBtn">↻ Actualizar inteligencia</button></div></div><div class="prospect-bucket-grid">'+[
  ['ACTION_NOW','Acción ahora','Listo para revisión humana'],
  ['RESEARCH_FIRST','Investigar primero','Aún falta cerrar incertidumbre'],
  ['STRATEGIC_WATCH','Vigilancia','Escala relevante, esperar trigger'],
  ['MONITOR','Monitorear','Mantener observación'],
  ['REVALIDATE','Revalidar','Evidencia/modelo a revisar']
 ].map(([key,label,help])=>'<button type="button" class="prospect-bucket '+(filter===key?'active':'')+'" data-prospect-bucket="'+key+'"><strong>'+counts[key]+'</strong><span>'+label+'</span><small>'+help+'</small></button>').join('')+'</div></section>';
 $('exportBtn').disabled=true;
 const max=Math.max(1,Math.ceil(rows.length/size));pageIndex=Math.min(pageIndex,max-1);
 $('pageNumber').textContent='Página '+(pageIndex+1)+' de '+max;$('previous').disabled=pageIndex===0;$('next').disabled=pageIndex+1>=max;
 if(!rows.length){$('recordList').innerHTML='<div class="panel empty">No hay candidatos con este filtro.</div>';return;}
 const pageRows=rows.slice(pageIndex*size,(pageIndex+1)*size);
 const cards='<div class="pi-modern-grid">'+pageRows.map(row=>{
   const b=prospectBucketMeta(row);
   const liveRadar=row.source_kind==='RADAR_LIVE';
   const scoreLabel=liveRadar?'RADAR '+(row.radar_score??'—'):'XWIN '+(row.xwin_score??'—');
   return '<article class="pi-modern-card '+(liveRadar?'pi-live-radar':'')+'"><header><div><span class="badge '+b.cls+'">'+esc(b.label)+'</span><h3>'+esc(row.name||'Institución')+'</h3><small>'+esc([row.district,row.department,row.ruc&&('RUC '+row.ruc)].filter(Boolean).join(' · '))+(row.source_kind!=='SNAPSHOT'?'<br>Radar verificado '+esc(row.radar_verified_at?new Date(row.radar_verified_at).toLocaleString('es-PE',{dateStyle:'short',timeStyle:'short'}):'sin fecha verificable'):'')+'</small></div><strong>'+esc(scoreLabel)+'</strong></header>'+
   (liveRadar?'<div class="pi-score-strip"><span><b>'+(row.radar_score??'—')+'</b><small>Radar</small></span><span><b>'+(row.radar_evidence_score??'—')+'</b><small>Evidencia</small></span><span><b>'+(row.radar_fit_score??'—')+'</b><small>Fit</small></span><span><b>'+(row.radar_budget_score??'—')+'</b><small>Presupuesto</small></span></div>':'<div class="pi-score-strip"><span><b>'+(row.xpps_score??'—')+'</b><small>XPPS</small></span><span><b>'+(row.xwin_confidence??'—')+'%</b><small>Confianza XWIN</small></span><span><b>'+(row.procurement_readiness_score??'—')+'</b><small>Readiness</small></span><span><b>'+(row.rollout_potential_score??'—')+'</b><small>Rollout</small></span></div>')+
   '<div class="pi-story"><p><b>Economía</b>'+esc(prospectEconomicLabel(row))+(row.market_segment_proxy?'<small>'+esc(row.market_segment_proxy)+' · conf. '+(row.economic_profile_confidence??'—')+'%</small>':'')+'</p>'+
   '<p><b>Escala</b>'+Number(row.network_campus_count||1)+' sede(s) · '+Number(row.network_department_count||1)+' departamento(s)<small>'+esc(row.procurement_model||'Modelo de compra no confirmado')+'</small></p>'+
   '<p><b>Siguiente lectura</b>'+esc(row.next_action||row.operating_recommendation||'Monitorear nueva evidencia.')+'</p></div>'+(row.radar_signal_id&&row.radar_actionable?'<button type="button" class="primary pi-promote" data-radar-promote="'+esc(row.radar_signal_id)+'">Promover a CRM →</button>':'')+'</article>';
 }).join('')+'</div>';
 $('recordList').innerHTML=cards;
 document.querySelectorAll('[data-prospect-bucket]').forEach(button=>button.addEventListener('click',()=>{prospectDashboardFilter='';$('filter').value=button.dataset.prospectBucket||'';pageIndex=0;renderPotentialProspects();}));
}

function opportunityOwnerName(row){
 return (data.users||[]).find(user=>user.id===row.owner_user_id)?.full_name||'Sin responsable';
}
function opportunityInstitutionName(row){
 return (data.institutions||[]).find(item=>item.id===row.institution_id)?.name||'Institución sin vincular';
}
function opportunityEconomics(row){
 const value=Number(row.value)||0;
 const probability=Math.max(0,Math.min(100,Number(row.probability)||0));
 const cost=row.estimated_cost===null||row.estimated_cost===undefined||row.estimated_cost===''?null:Number(row.estimated_cost);
 const margin=Number.isFinite(cost)?value-cost:null;
 const marginPct=margin===null||value<=0?null:margin/value*100;
 return {value,probability,weighted:value*probability/100,margin,marginPct};
}
function opportunityRisk(row){
 if(['WON','LOST'].includes(row.stage))return {risk:false,reasons:[]};
 const now=Date.now(),reasons=[];
 if(row.next_action_date&&Date.parse(row.next_action_date)<now)reasons.push('seguimiento vencido');
 if(row.expected_close_date){
  const close=new Date(row.expected_close_date+'T23:59:59');
  if(Number.isFinite(close.getTime())&&close.getTime()<now)reasons.push('cierre vencido');
 }
 const economics=opportunityEconomics(row);
 if(economics.marginPct!==null&&economics.marginPct<15)reasons.push('margen bajo');
 if(!row.owner_user_id)reasons.push('sin responsable');
 if(!row.next_action)reasons.push('sin próxima acción');
 return {risk:reasons.length>0,reasons};
}
function opportunityStageGroup(stage){
 if(['DETECTED','CONTACT_PENDING'].includes(stage))return 'LEAD';
 if(stage==='CONTACTED')return 'CONTACTED';
 if(['QUALIFIED','OPPORTUNITY'].includes(stage))return 'DIAGNOSIS';
 if(stage==='PROPOSAL')return 'PROPOSAL';
 if(stage==='NEGOTIATION')return 'NEGOTIATION';
 if(stage==='WON')return 'WON';
 if(stage==='LOST')return 'LOST';
 return 'LEAD';
}
function renderOpportunityBoard(){
 $('sellerSummary').hidden=true;
 $('importBtn').hidden=!writableFor('opportunities');
 $('importHelp').hidden=!writableFor('opportunities');

 const rows=filtered();
 const allFiltered=filterRecords(
  filterExecutiveRows(scopedRows('opportunities'),'opportunities',executiveFilter,executiveOwner),
  $('search').value,
  modules.opportunities.filter,
  $('filter').value,
  row=>[relatedName(row),opportunityOwnerName(row),row.next_action].filter(Boolean).join(' ')
 );
 const open=allFiltered.filter(row=>!['WON','LOST'].includes(row.stage));
 const economics=open.map(row=>({row,...opportunityEconomics(row),risk:opportunityRisk(row)}));
 const pipeline=economics.reduce((sum,row)=>sum+row.value,0);
 const forecast=economics.reduce((sum,row)=>sum+row.weighted,0);
 const knownMargins=economics.filter(row=>row.margin!==null);
 const margin=knownMargins.reduce((sum,row)=>sum+row.margin,0);
 const risky=economics.filter(row=>row.risk.risk);
 const riskValue=risky.reduce((sum,row)=>sum+row.value,0);

 $('recordCount').innerHTML=
  '<section class="opp-command">'+
   '<header><div><p class="eyebrow">DIRECCIÓN / OPORTUNIDADES</p><h2>Dinero, probabilidad y riesgo en una sola vista</h2><p>El tablero prioriza la cartera abierta. Ganadas y perdidas siguen disponibles mediante el filtro de etapa.</p></div><button type="button" class="primary" data-new-opportunity="1">+ Nueva oportunidad</button></header>'+
   '<div class="opp-kpis">'+
    '<button type="button" data-opp-filter="pipeline"><small>Pipeline abierto</small><strong>'+money(pipeline)+'</strong><span>'+open.length+' oportunidades</span></button>'+
    '<button type="button" data-opp-filter="forecast"><small>Forecast ponderado</small><strong>'+money(forecast)+'</strong><span>valor × probabilidad</span></button>'+
    '<button type="button" data-opp-filter="margin"><small>Margen potencial</small><strong>'+(knownMargins.length?money(margin):'—')+'</strong><span>'+(knownMargins.length+' con costo informado')+'</span></button>'+
    '<button type="button" class="'+(risky.length?'risk':'')+'" data-opp-filter="risk"><small>En riesgo</small><strong>'+risky.length+'</strong><span>'+money(riskValue)+'</span></button>'+
   '</div>'+
  '</section>';

 $('exportBtn').disabled=!!failures.opportunities||!rows.length;
 $('pageNumber').textContent='';
 $('previous').disabled=true;$('next').disabled=true;

 if(failures.opportunities){
  $('recordList').innerHTML='<div class="panel empty">No pudimos cargar las oportunidades. Pulsa Actualizar.</div>';
  return;
 }

 const stages=[
  ['LEAD','Lead','#2f7de1'],
  ['CONTACTED','Contactado','#5aa7ec'],
  ['DIAGNOSIS','Diagnóstico','#8b6fd6'],
  ['PROPOSAL','Propuesta','#f3b33d'],
  ['NEGOTIATION','Negociación','#ed7d31'],
  ['WON','Ganado','#36a77a']
 ];
 const lost=rows.filter(row=>row.stage==='LOST');
 const boardRows=$('filter').value==='LOST'?lost:rows.filter(row=>row.stage!=='LOST');

 const columns=stages.map(([key,label,color])=>{
  const stageRows=boardRows.filter(row=>opportunityStageGroup(row.stage)===key)
    .sort((a,b)=>{
      const ar=opportunityRisk(a).risk?1:0,br=opportunityRisk(b).risk?1:0;
      return br-ar||(Number(b.value)||0)-(Number(a.value)||0);
    });
  const total=stageRows.reduce((sum,row)=>sum+(Number(row.value)||0),0);
  const cards=stageRows.length?stageRows.map(row=>{
    const e=opportunityEconomics(row),risk=opportunityRisk(row);
    const close=row.expected_close_date?new Date(row.expected_close_date+'T12:00:00').toLocaleDateString('es-PE',{day:'2-digit',month:'short'}):'Sin fecha';
    const marginLabel=e.marginPct===null?'Margen —':('Margen '+e.marginPct.toFixed(0)+'%');
    return '<article class="opp-card '+(risk.risk?'is-risk':'')+'">'+
      '<header><div><small>'+esc(opportunityInstitutionName(row))+'</small><h3>'+esc(row.name||'Oportunidad')+'</h3></div>'+(risk.risk?'<span class="opp-risk-badge">RIESGO</span>':'')+'</header>'+
      '<div class="opp-card-value"><strong>'+money(e.value)+'</strong><span>'+e.probability+'% prob. · '+money(e.weighted)+' ponderado</span></div>'+
      '<div class="opp-card-metrics"><span><small>'+marginLabel+'</small><b>'+(e.margin===null?'Costo pendiente':money(e.margin))+'</b></span><span><small>Cierre</small><b>'+esc(close)+'</b></span></div>'+
      '<div class="opp-card-owner"><span>'+esc(opportunityOwnerName(row))+'</span></div>'+
      '<p class="opp-card-next"><small>Siguiente acción</small><strong>'+esc(row.next_action||'Definir próxima acción')+'</strong></p>'+
      (risk.risk?'<p class="opp-card-risk-reasons">'+esc(risk.reasons.join(' · '))+'</p>':'')+
      '<footer><button type="button" data-edit="'+row.id+'" data-table="opportunities">Abrir</button></footer>'+
    '</article>';
  }).join(''):'<div class="opp-column-empty">Sin oportunidades</div>';
  return '<section class="opp-column" style="--opp-stage:'+color+'">'+
    '<header><div><i></i><strong>'+label+'</strong></div><span>'+stageRows.length+'</span></header>'+
    '<div class="opp-column-total">'+money(total)+'</div>'+
    '<div class="opp-column-cards">'+cards+'</div>'+
  '</section>';
 }).join('');

 const lostSection=$('filter').value==='LOST'
  ?'<section class="opp-lost-list"><h3>Oportunidades perdidas</h3>'+lost.map(row=>'<button data-edit="'+row.id+'" data-table="opportunities"><span>'+esc(row.name||'Oportunidad')+'</span><b>'+money(row.value)+'</b></button>').join('')+'</section>'
  :'';

 $('recordList').innerHTML='<section class="opp-board">'+columns+'</section>'+lostSection;
 const add=document.querySelector('[data-new-opportunity]');if(add)add.onclick=()=>openEditor('opportunities');
 document.querySelectorAll('[data-opp-filter]').forEach(button=>button.onclick=()=>{
  const type=button.dataset.oppFilter;
  if(type==='risk'){executiveFilter='risk';$('filter').value='';}
  else if(type==='pipeline'){executiveFilter='pipeline';$('filter').value='';}
  else {executiveFilter='';$('filter').value='';}
  renderOpportunityBoard();
 });
}


function directorManagementHeader(targetPage,rows){
 if(!canViewDashboard())return '';
 const now=Date.now();
 if(targetPage==='users'){
   const sellers=rows.filter(row=>['SALES','MANAGER'].includes(row.role));
   const openTasks=(data.tasks||[]).filter(row=>!['COMPLETED','CANCELLED'].includes(row.status));
   const overdue=openTasks.filter(row=>row.due_at&&Date.parse(row.due_at)<now);
   const openOpps=(data.opportunities||[]).filter(row=>!['WON','LOST'].includes(row.stage));
   const ownedOpps=openOpps.filter(row=>row.owner_user_id);
   const orphanOpps=openOpps.length-ownedOpps.length;
   return '<section class="director-page-command"><header><div><small>EQUIPO Y CUMPLIMIENTO</small><h2>¿El equipo está ejecutando y tiene carga correctamente asignada?</h2><p>Supervisa responsables, tareas vencidas, cartera y cobertura de metas antes de intervenir.</p></div></header>'+
    '<div class="director-page-kpis"><article><small>EJECUTIVOS</small><strong>'+sellers.length+'</strong><span>usuarios comerciales / manager</span></article>'+
    '<article class="'+(overdue.length?'warn':'')+'"><small>TAREAS VENCIDAS</small><strong>'+overdue.length+'</strong><span>requieren seguimiento</span></article>'+
    '<article><small>OPORTUNIDADES ASIGNADAS</small><strong>'+ownedOpps.length+'</strong><span>con responsable</span></article>'+
    '<article class="'+(orphanOpps?'warn':'')+'"><small>SIN RESPONSABLE</small><strong>'+orphanOpps+'</strong><span>oportunidades abiertas</span></article></div>'+
   '</section>';
 }
 if(targetPage==='goals'){
   const goals=rows;
   const openGoals=goals.filter(row=>{
     const start=Date.parse(String(row.period_start||'')+'T00:00:00'),end=Date.parse(String(row.period_end||'')+'T23:59:59');
     return Number.isFinite(start)&&Number.isFinite(end)&&start<=now&&now<=end;
   });
   const won=(data.opportunities||[]).filter(row=>row.stage==='WON');
   const targetTotal=openGoals.reduce((s,row)=>s+(Number(row.target_won_value)||0),0);
   const ownerSet=new Set(openGoals.map(row=>row.owner_user_id).filter(Boolean));
   const wonCurrent=won.filter(row=>!ownerSet.size||ownerSet.has(row.owner_user_id)).reduce((s,row)=>s+(Number(row.value)||0),0);
   const attainment=targetTotal>0?Math.round(wonCurrent/targetTotal*100):null;
   return '<section class="director-page-command"><header><div><small>METAS Y CUMPLIMIENTO</small><h2>Objetivos que Dirección debe hacer cumplir</h2><p>La meta no es solo registrar un número: debe tener responsable, período y seguimiento contra ventas ganadas.</p></div></header>'+
    '<div class="director-page-kpis"><article><small>METAS VIGENTES</small><strong>'+openGoals.length+'</strong><span>en período actual</span></article>'+
    '<article><small>OBJETIVO VIGENTE</small><strong>'+money(targetTotal)+'</strong><span>ventas ganadas</span></article>'+
    '<article><small>VENTAS GANADAS</small><strong>'+money(wonCurrent)+'</strong><span>según datos actuales</span></article>'+
    '<article class="'+(attainment!==null&&attainment<70?'warn':'')+'"><small>CUMPLIMIENTO</small><strong>'+(attainment===null?'—':attainment+'%')+'</strong><span>contra objetivo vigente</span></article></div>'+
   '</section>';
 }
 if(targetPage==='meetings'){
   const future=rows.filter(row=>!['COMPLETED','CANCELLED'].includes(row.status)&&Date.parse(row.start_at)>=now);
   const next7=future.filter(row=>Date.parse(row.start_at)<=now+7*86400000);
   const unconfirmed=future.filter(row=>!['ACCEPTED'].includes(row.attendee_status)).length;
   const unowned=future.filter(row=>!row.owner_user_id).length;
   return '<section class="director-page-command"><header><div><small>AGENDA Y REUNIONES</small><h2>Coordina los compromisos del equipo y evita reuniones sin dueño</h2><p>Dirección puede crear reuniones, asignar responsable, revisar confirmación del cliente y detectar sobrecarga.</p></div><button type="button" class="primary" data-new-director-meeting="1">+ Asignar reunión</button></header>'+
    '<div class="director-page-kpis"><article><small>PRÓXIMAS 7 DÍAS</small><strong>'+next7.length+'</strong><span>reuniones activas</span></article>'+
    '<article class="'+(unconfirmed?'warn':'')+'"><small>SIN CONFIRMACIÓN</small><strong>'+unconfirmed+'</strong><span>del cliente</span></article>'+
    '<article class="'+(unowned?'warn':'')+'"><small>SIN RESPONSABLE</small><strong>'+unowned+'</strong><span>requieren asignación</span></article>'+
    '<article><small>FUTURAS</small><strong>'+future.length+'</strong><span>compromisos abiertos</span></article></div>'+
   '</section>';
 }
 if(targetPage==='catalog_products'){
   const active=rows.filter(row=>row.active!==false);
   const supplierNames=[...new Set(rows.map(row=>String(row.supplier_name||'').trim()).filter(Boolean))];
   const countries=[...new Set(rows.map(row=>String(row.origin_country||'').trim()).filter(Boolean))];
   const expiring=active.filter(row=>row.price_valid_until&&Date.parse(String(row.price_valid_until)+'T23:59:59')<now+30*86400000).length;
   return '<section class="director-page-command"><header><div><small>PROVEEDORES Y NEGOCIACIÓN</small><h2>Qué proveedores sostienen nuestra oferta y dónde negociar</h2><p>Revisa concentración, vigencia de precios y origen antes de comprometer una propuesta al cliente.</p></div></header>'+
    '<div class="director-page-kpis"><article><small>PROVEEDORES</small><strong>'+supplierNames.length+'</strong><span>identificados en catálogo</span></article>'+
    '<article><small>PRODUCTOS ACTIVOS</small><strong>'+active.length+'</strong><span>oferta disponible</span></article>'+
    '<article><small>PAÍSES DE ORIGEN</small><strong>'+countries.length+'</strong><span>dependencia de suministro</span></article>'+
    '<article class="'+(expiring?'warn':'')+'"><small>PRECIOS A REVISAR</small><strong>'+expiring+'</strong><span>vencidos o próximos a vencer</span></article></div>'+
   '</section>';
 }
 if(targetPage==='institutions'){
   const opps=data.opportunities||[];
   const activeAccounts=new Set(opps.filter(row=>!['LOST'].includes(row.stage)).map(row=>row.institution_id).filter(Boolean));
   const withContact=new Set((data.contacts||[]).map(row=>row.institution_id).filter(Boolean));
   const noContact=rows.filter(row=>!withContact.has(row.id)).length;
   const noOpportunity=rows.filter(row=>!activeAccounts.has(row.id)).length;
   return '<section class="director-page-command"><header><div><small>CUENTAS Y ALIANZAS</small><h2>Relaciones institucionales que Dirección debe desarrollar</h2><p>Esta vista distingue instituciones registradas de relaciones comerciales activas. Una institución no equivale todavía a una alianza formal.</p></div></header>'+
    '<div class="director-page-kpis"><article><small>INSTITUCIONES</small><strong>'+rows.length+'</strong><span>cuentas registradas</span></article>'+
    '<article><small>CON ACTIVIDAD COMERCIAL</small><strong>'+activeAccounts.size+'</strong><span>con oportunidad asociada</span></article>'+
    '<article class="'+(noContact?'warn':'')+'"><small>SIN CONTACTO</small><strong>'+noContact+'</strong><span>requieren decisor</span></article>'+
    '<article><small>SIN OPORTUNIDAD</small><strong>'+noOpportunity+'</strong><span>potencial para relación / alianza</span></article></div>'+
   '</section>';
 }
 if(targetPage==='supplier_relationships'){
   const active=rows.filter(row=>row.status==='ACTIVE');
   const negotiating=rows.filter(row=>row.status==='NEGOTIATING');
   const strategic=rows.filter(row=>['STRATEGIC','EXCLUSIVE'].includes(row.relationship_level));
   const due=rows.filter(row=>row.next_action_date&&Date.parse(row.next_action_date)<now).length;
   return '<section class="director-page-command"><header><div><small>GESTIÓN DE PROVEEDORES</small><h2>Condiciones, relación y negociación con proveedores</h2><p>Dirección controla aquí la relación comercial con cada proveedor: condiciones, nivel estratégico, tiempos y próxima acción.</p></div></header>'+
    '<div class="director-page-kpis"><article><small>ACTIVOS</small><strong>'+active.length+'</strong><span>proveedores vigentes</span></article>'+
    '<article><small>NEGOCIANDO</small><strong>'+negotiating.length+'</strong><span>condiciones abiertas</span></article>'+
    '<article><small>ESTRATÉGICOS</small><strong>'+strategic.length+'</strong><span>preferencia alta / exclusividad</span></article>'+
    '<article class="'+(due?'warn':'')+'"><small>SEGUIMIENTOS VENCIDOS</small><strong>'+due+'</strong><span>requieren intervención</span></article></div>'+
   '</section>';
 }
 if(targetPage==='strategic_alliances'){
   const active=rows.filter(row=>row.status==='ACTIVE');
   const negotiating=rows.filter(row=>row.status==='NEGOTIATING');
   const exploring=rows.filter(row=>row.status==='EXPLORING');
   const review=rows.filter(row=>row.renewal_date&&Date.parse(String(row.renewal_date)+'T23:59:59')<now+60*86400000).length;
   return '<section class="director-page-command"><header><div><small>ALIANZAS ESTRATÉGICAS</small><h2>Relaciones que amplían capacidades, mercado o posicionamiento</h2><p>Una alianza se gestiona por objetivo, valor mutuo, responsable, vigencia y próxima decisión; no se confunde con una institución registrada.</p></div></header>'+
    '<div class="director-page-kpis"><article><small>ACTIVAS</small><strong>'+active.length+'</strong><span>alianzas vigentes</span></article>'+
    '<article><small>NEGOCIANDO</small><strong>'+negotiating.length+'</strong><span>acuerdos en curso</span></article>'+
    '<article><small>EXPLORANDO</small><strong>'+exploring.length+'</strong><span>relaciones potenciales</span></article>'+
    '<article class="'+(review?'warn':'')+'"><small>REVISIÓN ≤60 DÍAS</small><strong>'+review+'</strong><span>renovación o revisión próxima</span></article></div>'+
   '</section>';
 }
 return '';
}
function renderRecords(){
 if(page==='prospects'){renderPotentialProspects();return;}
 if(page==='opportunities'){renderOpportunityBoard();return;}
 if(page==='now'){renderNow();return;}
 if(page==='radar'){renderRadarRecords();return;}
 if(page==='mail'){renderMailRecords();return;}
 if(page==='tasks'){renderTaskRecords();return;}
 const isUsers=page==='users',isGoals=page==='goals',isExpenses=page==='expenses',isSuppliers=page==='supplier_relationships',isAlliances=page==='strategic_alliances';
 $('recordContext').hidden=!executiveFilter&&!executiveOwner&&!sellerQuickFilter;
 const sellerFilterLabel={active:'Prospectos activos',action:'Requieren acción',mature:'Madurez alta',meeting:'Con reunión próxima'}[sellerQuickFilter];
 $('recordContextLabel').textContent=[{won:'Ganadas con cierre previsto este mes',pipeline:'Cartera abierta',risk:'Cartera en riesgo'}[executiveFilter],executiveOwner?'Vendedor: '+(data.users.find(row=>row.id===executiveOwner)?.full_name||'seleccionado'):'',sellerFilterLabel].filter(Boolean).join(' · ');
 $('importBtn').hidden=page==='quotes'||isUsers||isGoals||!writableFor(page);$('importBtn').disabled=loading||busy||!!failures[page];$('importHelp').hidden=page==='quotes'||isUsers||isGoals||!writableFor(page);
 $('sellerSummary').hidden=canViewDashboard()||!['leads','tasks'].includes(page);$('sellerSummary').innerHTML=page==='tasks'?renderTaskPrioritySummary():renderSellerWorkspaceSummary();
 const rows=filtered();const max=Math.max(1,Math.ceil(rows.length/size));pageIndex=Math.min(pageIndex,max-1);
 const directorCountLabel={quotes:'cotizaciones',users:'miembros del equipo',goals:'metas definidas',meetings:'reuniones',supplier_relationships:'proveedores',strategic_alliances:'alianzas',catalog_products:'productos de catálogo',institutions:'instituciones'}[page];
 $('recordCount').textContent=failures[page]?'Información no disponible':rows.length+' '+(directorCountLabel||'registros');
 $('exportBtn').disabled=!!failures[page]||!rows.length;
 $('pageNumber').textContent='Página '+(pageIndex+1)+' de '+max;$('previous').disabled=pageIndex===0;$('next').disabled=pageIndex+1>=max;
 const config=modules[page],canEdit=writableFor(page);
 const secondHeader=page==='quotes'?'Oportunidad':isUsers?'Rol':isGoals?'Responsable':isSuppliers?'País / contacto':isAlliances?'Institución':isExpenses?'Fecha del gasto':['tasks','meetings','deliverables','documents'].includes(page)?'Prospecto':page==='institutions'?'Ciudad':['catalog_products','cost_profiles'].includes(page)?'Origen / destino':'Institución';
 const detailHeader=page==='quotes'?(canViewDashboard()?'Venta / margen real':'Venta sin IGV'):isGoals?'Metas y presupuesto':isSuppliers?'Condiciones / próxima acción':isAlliances?'Objetivo / próxima acción':isExpenses?'Importe':page==='tasks'?'Urgencia dinámica':page==='meetings'?'Fecha y modalidad':page==='documents'?'Carpeta / versión':(['leads','opportunities'].includes(page)?'Valor estimado':page==='catalog_products'?(canViewDashboard()?'Precio proveedor':'Categoría'):page==='cost_profiles'?'Tipo de cambio':'Detalle');
 const pageRows=rows.slice(pageIndex*size,(pageIndex+1)*size);
 const rowsMarkup=pageRows.map(row=>{
  const secondCell=page==='quotes'?esc(relationName('opportunity_id',row)||'Oportunidad'):isUsers?badge(row.role,page):isGoals?esc(relationName('owner_user_id',row)||'Organización'):isSuppliers?(esc(row.country||'—')+'<small>'+esc(row.contact_name||row.contact_email||'Contacto pendiente')+'</small>'):isAlliances?esc(relationName('institution_id',row)||'Sin institución vinculada'):isExpenses?esc(row.expense_date||'Sin fecha'):['tasks','meetings','deliverables','documents'].includes(page)?esc(relationName('lead_id',row)||'Sin prospecto vinculado'):page==='catalog_products'?esc(row.origin_country||'—')+' → Perú':page==='cost_profiles'?esc(row.origin_country||'—')+' → '+esc(row.destination_country||'—'):esc(page==='institutions'?row.city||'—':relatedName(row)||'Sin vincular');
  const stateCell=page==='quotes'?badge(row.status,page):isGoals?'<span class="badge success">Meta definida</span>':isSuppliers?badge(row.status,page):isAlliances?badge(row.status,page):page==='catalog_products'?(row.active===false?'<span class="badge warn">Inactivo</span>':'<span class="badge success">Activo</span>'):badge(row[config.filter],page);
  const quoteFinancial=page==='quotes'?(data.quote_financials||[]).find(item=>item.quote_id===row.id):null;
  const detail=page==='quotes'?(!canViewDashboard()?money(row.net_sale):quoteFinancial?money(quoteFinancial.net_sale)+'<small>Margen '+Number(quoteFinancial.real_margin_pct||0).toFixed(1)+'% · Utilidad '+money(quoteFinancial.gross_profit)+'</small>'+(quoteFinancial.requires_margin_approval?'<small class="warn">Requiere aprobación de margen</small>':''):'Sin partidas todavía'):isGoals?'Ventas '+money(row.target_won_value)+'<small>Margen bruto '+money(row.target_margin)+'</small><small>Gastos '+(row.target_expenses===null||row.target_expenses===undefined?'Sin presupuesto':money(row.target_expenses))+'</small>':isSuppliers?('<strong>'+esc(supplierLevel[row.relationship_level]||row.relationship_level)+'</strong><small>'+esc(row.payment_terms||row.terms_summary||'Condiciones por definir')+'</small><small>'+esc(row.next_action||'Sin próxima acción')+'</small>'):isAlliances?('<strong>'+esc(allianceType[row.alliance_type]||row.alliance_type)+'</strong><small>'+esc(row.strategic_objective||'Objetivo por definir')+'</small><small>'+esc(row.next_action||'Sin próxima acción')+'</small>'):isExpenses?money(row.amount):page==='opportunities'?money(row.value):page==='leads'?money(row.estimated_value):page==='catalog_products'?(canViewDashboard()?catalogMoney(row.supplier_unit_price):esc(row.category||'')):page==='cost_profiles'?Number(row.exchange_rate||0).toFixed(2):page==='tasks'?urgencyCell(row):page==='meetings'?('<strong>'+esc(date(row.start_at))+'</strong><small>'+esc(enums.meetingMode[row.mode]||row.mode)+' · '+esc(date(row.end_at))+'</small>'):page==='documents'?('<strong>'+esc(enums.documentCategory[row.category]||row.category)+'</strong><small>Versión actual: v'+Number(row.current_version||0)+'</small>'):page==='activities'?esc(date(row.occurred_at)):esc(row.phone||'—');
  const actionLabel=canEdit?'Editar':'Ver';
  const rowName=page==='quotes'?((row.title||'Cotización')+' · v'+(row.revision||0)+(row.is_test?' · PRUEBA':'')):page==='catalog_products'?catalogDisplayName(row):nameOf(row)||('Meta '+row.period_start);
  const subline=page==='quotes'?(!canViewDashboard()?'Cotización comercial':('Margen objetivo '+Number(row.target_margin_pct||0).toFixed(1)+'% · mínimo '+Number(row.minimum_margin_pct||0).toFixed(1)+'%')):isGoals?(row.period_start+' → '+row.period_end):isSuppliers?(row.website||row.contact_email||'Relación con proveedor'):isAlliances?((allianceType[row.alliance_type]||row.alliance_type)+' · '+(row.status||'')):isExpenses?(row.currency||'PEN'):(row.email||row.next_action||row.job_title||row.category||row.notes||'');
  return '<tr><td><strong>'+esc(rowName)+'</strong><small>'+esc(subline)+'</small></td><td>'+secondCell+'</td><td>'+stateCell+'</td><td>'+detail+'</td>'+(page==='leads'?'<td>'+maturityCell(row)+'</td>':'')+'<td><div class="row-actions">'+(page==='leads'?'<button class="primary" data-lead-detail="'+row.id+'">Abrir expediente comercial</button>':'')+(page==='documents'&&Number(row.current_version)>0?'<button data-open-document="'+row.id+'">Abrir archivo</button>':'')+'<button data-edit="'+row.id+'" data-table="'+page+'">'+actionLabel+'</button>'+(page==='leads'&&writable()?'<button data-activity-lead="'+row.id+'">Registrar movimiento</button>':'')+(!isUsers&&page!=='quotes'&&canDelete()?'<button class="danger-text" data-delete="'+row.id+'" data-table="'+page+'">Eliminar</button>':'')+'</div></td></tr>';
 }).join('');
 const leadCards=page==='leads'?renderLeadCards(pageRows):'';
 const managerHeader=directorManagementHeader(page,rows);
 const baseContent=failures[page]?'<div class="panel empty">No pudimos cargar estos registros. Pulsa Actualizar.</div>':!rows.length?`<div class="panel empty">${$('search').value||$('filter').value?'No hay coincidencias. Cambia la búsqueda o el filtro.':'Aún no hay registros. Crea el primero con el botón superior.'}</div>`:`${leadCards}<div class="table-wrap ${page==='leads'?'lead-desktop-table':''}"><table><thead><tr><th>Nombre</th><th>${secondHeader}</th><th>Estado / tipo</th><th>${detailHeader}</th>${page==='leads'?'<th>Madurez / potencial</th>':''}<th>Acción</th></tr></thead><tbody>${rowsMarkup}</tbody></table></div>`;
 $('recordList').innerHTML=managerHeader+baseContent;
 const meetingBtn=document.querySelector('[data-new-director-meeting]');if(meetingBtn)meetingBtn.onclick=()=>openEditor('meetings');
}
function localDateTime(value){if(!value)return '';const d=new Date(value);if(!Number.isFinite(d.getTime()))return '';return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
function importValue(source,field){
 const keys=[normalize(field.key),normalize(field.label)];
 const key=keys.find(candidate=>Object.hasOwn(source,candidate));
 const raw=String(key?source[key]??'':'').trim();
 if(!raw)return '';
 if(field.type==='checkbox')return /^(true|1|si|sí)$/i.test(raw);
 if(field.options){
  const found=Object.entries(field.options).find(([option,label])=>normalize(option)===normalize(raw)||normalize(label)===normalize(raw));
  return found?found[0]:raw;
 }
 if(field.type==='relation'){
  const table=relationTable(field.key);
  const found=scopedRows(table).find(row=>row.id===raw||normalize(nameOf(row))===normalize(raw));
  return found?.id||'__missing__:'+raw;
 }
 if(field.type==='number'){
  const normalized=raw.replace(/^(?:S\/|PEN|USD)\s*/i,'').trim().replace(',','.');
  return (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)?Number(normalized):NaN)/(costRateKeys.has(field.key)?100:1);
 }
 if(field.type==='datetime-local'||field.type==='date'){
  const parsed=new Date(raw);
  if(field.type==='date'&&/^\d{4}-\d{2}-\d{2}$/.test(raw)&&Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)!==raw)return raw;
  return Number.isFinite(parsed.getTime())?(field.type==='date'?parsed.toISOString().slice(0,10):parsed.toISOString()):raw;
 }
 return raw;
}
function buildImport(table,rows){
 const errors=[],payloads=[];
 rows.forEach((source,index)=>{
  const payload={},prefix='Fila '+(index+2)+': ';
  for(const field of fieldsFor(table)){if(field.transient)continue;
   const value=importValue(source,field);
   if(String(value).startsWith('__missing__:'))errors.push(prefix+'no se encontró '+field.label+' “'+String(value).slice(12)+'”.');
   if(field.required&&!String(value).trim())errors.push(prefix+'falta '+field.label+'.');
   if(value!==''&&field.type==='number'&&(!Number.isFinite(value)||value<0||(['score','probability','discount_pct','target_margin_pct','minimum_margin_pct'].includes(field.key)&&value>100)||(costRateKeys.has(field.key)&&value>1)||(field.key==='quantity'&&(!Number.isInteger(value)||value<1))||(field.key==='exchange_rate'&&value<=0)))errors.push(prefix+'revisa '+field.label+'.');
   if(value!==''&&field.options&&!Object.hasOwn(field.options,value))errors.push(prefix+'opción inválida en '+field.label+'.');
   if(value!==''&&['date','datetime-local'].includes(field.type)){
    const parsed=new Date(value);
    if(!Number.isFinite(parsed.getTime())||(field.type==='date'&&parsed.toISOString().slice(0,10)!==value))errors.push(prefix+'fecha inválida en '+field.label+'.');
   }
   payload[field.key]=value===''?null:value;
  }
  const relationError=editorRelationshipError(payload);if(relationError)errors.push(prefix+relationError);
  if(table==='activities'&&Boolean(payload.next_action)!==Boolean(payload.next_action_date))errors.push(prefix+'completa la próxima acción y su fecha.');
  if(['score','probability','quantity'].some(key=>payload[key]!=null&&!Number.isInteger(payload[key])))errors.push(prefix+'los porcentajes manuales y la cantidad deben ser enteros.');
  if(!errors.some(error=>error.startsWith(prefix)))payloads.push(payload);
 });
 return {errors,payloads};
}
async function importCsvFile(event){
 const file=event.target.files?.[0];event.target.value='';if(!file)return;
 const table=page,version=loadVersion,userId=session?.user?.id,org=profile?.organization_id;
 if(busy||loading||!writableFor(table)||['users','goals'].includes(table)||failures[table])return;
 const sourceAtStart=dataSource;
 const text=await file.text();
 if(version!==loadVersion||page!==table||sourceAtStart!==dataSource||userId!==session?.user?.id||!writableFor(table))return;
 const rows=parseCsv(text);
 if(!rows.length){notice('El CSV está vacío o no tiene encabezados.',true);return;}
 const result=buildImport(table,rows);
 if(result.errors.length){notice(result.errors.slice(0,3).join(' '),true);return;}
 if(!window.confirm('Se importarán '+result.payloads.length+' registros en '+modules[table].label+'. ¿Continuar?'))return;
 busy=true;render();notice('Importando '+result.payloads.length+' registros…');
 try{
  if(dataSource==='demo'){
   mutateDemo(demoData,table,'insert',result.payloads,{userId:currentActor(),org});persistDemo();loadDemo();notice(demoSavedMessage());return;
  }
  const {error}=await sb.from(databaseTable(table)).insert(result.payloads.map(row=>({...row,organization_id:org,created_by:userId})));
  if(error)throw error;
  if(version!==loadVersion||userId!==session?.user?.id)return;
  busy=false;await reload();notice('Se importaron '+result.payloads.length+' registros correctamente.');
 }catch(error){if(version===loadVersion)notice(errorText(error),true);}
 finally{busy=false;render();}
}
async function removeRecord(table,id){
 if(table==='users'||!accessible(table)||!canDelete()||busy||loading)return;
 const row=scopedRows(table).find(item=>item.id===id);if(!row)return;
 if(!window.confirm('¿Eliminar '+nameOf(row)+'? Esta acción no se puede deshacer.'))return;
 busy=true;notice('Eliminando…');
 try{
  if(dataSource==='demo'){
   mutateDemo(demoData,table,'delete',null,{id,userId:currentActor(),org:profile.organization_id});persistDemo();loadDemo();notice(demoSavedMessage());return;
  }
  if(table==='documents'){
   const paths=(data.document_versions||[]).filter(version=>version.document_id===id).map(version=>version.storage_path).filter(Boolean);
   if(paths.length){const removed=await sb.storage.from('crm-documents').remove(paths);if(removed.error)throw removed.error;}
  }
  const {error}=await sb.from(databaseTable(table)).delete().eq('id',id).eq('organization_id',profile.organization_id);
  if(error)throw error;
  busy=false;await reload();notice('Registro eliminado correctamente.');
 }catch(error){notice(errorText(error),true);}
 finally{busy=false;render();}
}

// Linked fields are real foreign keys. Keep the form consistent without inventing interactions.
function editorRelationRows(key,row={}){
 const list=scopedRows(relationTable(key));
 return key==='contact_id'&&row.institution_id?list.filter(contact=>!contact.institution_id||contact.institution_id===row.institution_id):list;
}
function editorRelationshipError(payload){
 if(payload.contact_id){
  const contact=scopedRows('contacts').find(row=>row.id===payload.contact_id);
  if(!contact)return 'Selecciona un contacto disponible.';
  if(contact.institution_id&&!payload.institution_id)payload.institution_id=contact.institution_id;
  if(contact.institution_id&&contact.institution_id!==payload.institution_id)return 'El contacto debe pertenecer a la institución seleccionada.';
 }
 if(payload.lead_id){
  const lead=scopedRows('leads').find(row=>row.id===payload.lead_id);
  if(!lead)return 'Selecciona un prospecto disponible.';
  if(lead.institution_id&&payload.institution_id&&lead.institution_id!==payload.institution_id)return 'La institución debe coincidir con la del prospecto. Corrige primero el prospecto si cambió de institución.';
 }
 return '';
}
function syncEditorRelations(changed){
 if(!['institution_id','contact_id','lead_id'].includes(changed)||!editTable||busy)return;
 const available=fieldsFor(editTable).map(field=>field.key);
 const node=key=>available.includes(key)?document.getElementById('field-'+key):null;
 const institution=node('institution_id'),contact=node('contact_id'),lead=node('lead_id');
 if(changed==='lead_id'&&lead){
  const chosen=scopedRows('leads').find(row=>row.id===lead.value);
  if(institution)institution.value=chosen?.institution_id||'';
  if(contact)contact.dataset.preferred=chosen?.contact_id||'';
 }
 if(changed==='contact_id'&&contact&&institution){
  const chosen=scopedRows('contacts').find(row=>row.id===contact.value);
  if(chosen?.institution_id&&!institution.value)institution.value=chosen.institution_id;
 }
 if(contact){
  const old=changed==='lead_id'?contact.dataset.preferred||'':contact.value;
  const rows=editorRelationRows('contact_id',{institution_id:institution?.value||''});
  contact.innerHTML='<option value="">Sin vincular</option>'+rows.map(row=>'<option value="'+esc(row.id)+'">'+esc(nameOf(row))+'</option>').join('');
  contact.value=rows.some(row=>row.id===old)?old:'';
  const help=document.getElementById('relationHelp');
  if(help)help.textContent=rows.length?'Selecciona el contacto correspondiente; la selección se guarda junto al registro.':'No hay contactos para esta institución. Registra primero el contacto en el módulo Contactos.';
 }
}

function openEditor(table,id=null,initialValues={}){
 if(table==='quotes'){if(!profile||loading||busy)return false;if(dataSource!=='live'){notice('El cotizador utiliza el catálogo real. Cambia a Datos reales.',true);return false;}openQuoteEditor({sb,profile,data,workspace,quoteId:id,onSaved:reload}).catch(e=>notice(e.message,true));return true;}
 assistantEditorOpportunity=null;
 if(!accessible(table)||loading||busy||failures[table])return false; if(table==='users'&&(!id||!canManageUsers()))return false; if(table==='goals'&&!canManageGoals())return false; if(!id&&!writableFor(table))return false;
 const dependencies=fieldsFor(table).filter(f=>f.type==='relation').map(f=>relationTable(f.key));
 if(dependencies.some(k=>failures[k])){notice('Actualiza los módulos vinculados antes de abrir este formulario para conservar las relaciones del registro.',true);return false;}
 const row=id?scopedRows(table).find(r=>r.id===id):{owner_user_id:table==='goals'?null:currentActor(),assigned_to:currentActor(),...(table==='expenses'?{expense_date:localDay(new Date()),currency:'PEN',category:'OPERATIONS'}:{}),...initialValues};if(!row)return false;
 editTable=table;editId=id;editingVersion=row.updated_at||null;
 $('editorTitle').textContent=table==='activities'&&!id?'Registrar movimiento':`${id?(writableFor(table)?'Editar':'Ver'):'Crear'} ${modules[table].singular}`;$('formMsg').textContent='';
 $('fields').innerHTML=fieldsFor(table).map(field=>{
 let value=row[field.key]??({country:'Peru',type:table==='activities'?'':'OTHER',priority:'MEDIUM',score:0,value:0,estimated_value:0,estimated_cost:'',probability:10,target_margin:0,target_won_value:0,active:true,quote_enabled:false,recoverable_igv:true,minimum_margin_pct:20,target_margin_pct:30,supplier_advance_pct:100,quantity:1,discount_pct:0,negotiated_unit_price:''}[field.key]??'');if(field.type==='datetime-local')value=localDateTime(value);if(costRateKeys.has(field.key)&&value!=='')value=Number(value)*100;
 let options=field.options;if(field.type==='relation')options=Object.fromEntries(editorRelationRows(field.key,row).map(r=>[r.id,nameOf(r)]));
 if(options&&value&&!Object.hasOwn(options,value))options={...options,[value]:'Valor actual: '+String(value)+' (revisar)'};
 let input;
 const attrs=`id="field-${field.key}" name="${field.key}" ${field.required?'required':''} ${!writableFor(editTable)?'disabled':''}`;
 if(options)input=`<select ${attrs}><option value="" ${value===''?'selected':''}>${field.type==='relation'?'Sin vincular':field.required?'Selecciona una opción':'Sin registrar'}</option>${Object.entries(options).map(([k,v])=>`<option value="${esc(k)}" ${value===k?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
 else if(field.type==='textarea')input=`<textarea ${attrs}>${esc(value)}</textarea>`;
 else if(field.type==='checkbox')input=`<input ${attrs} type="checkbox" ${value!==false?'checked':''}>`;
 else if(field.type==='file')input=`<input ${attrs} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.txt,.csv">`;
 else input=`<input ${attrs} type="${field.type}" value="${esc(value)}" ${field.type==='number'?`min="0" step="${['score','probability','quantity',...costRateKeys].includes(field.key)?1:'0.01'}" ${['score','probability',...costRateKeys].includes(field.key)?'max="100"':''}`:''} ${field.key==='ruc'?'pattern="[0-9]{11}" title="Ingresa 11 dígitos"':''}>`;
 return `<div class="${field.type==='textarea'?'full':''}"><label for="field-${field.key}">${field.label}${field.required?' *':''}</label>${input}</div>`;
 }).join('');
 if(table==='expenses')$('fields').insertAdjacentHTML('beforeend','<p class="full muted">Registra gastos operativos en soles. Los costos directos de las ventas se toman del costo estimado de cada oportunidad; no los registres aquí otra vez. Un gasto con fecha futura se incluirá cuando llegue esa fecha.</p>');
 if(table==='goals')$('fields').insertAdjacentHTML('beforeend','<p class="full muted">Para el tablero general, deja el responsable sin vincular. El presupuesto de gastos corresponde al periodo completo; vacío significa sin presupuesto y 0 significa que no se prevén gastos. La meta de margen bruto se calcula antes de gastos operativos. El avance a la fecha se distribuye por días calendario.</p>');
 const leadScore=id&&table==='leads'?(data.scores||[]).find(item=>item.lead_id===id):null;
 if(table==='opportunities'&&canViewDashboard()){
  $('fields').insertAdjacentHTML('beforeend','<section id="quotePreview" class="quote-insight full" aria-live="polite"></section>');
  updateQuotePreview();
 }
 if(table==='leads'){
  const scoreValue=leadScore?Math.max(0,Math.min(100,Number(leadScore.total_score)||0)):0;
  const linkedOpportunity=(data.opportunities||[]).find(item=>item.lead_id===id);
  const scoreLabel=row.status==='CONVERTED'?'Potencial al convertir':'Potencial calculado';
  const scoreRecommendation=row.status==='CONVERTED'?(linkedOpportunity?'Lead convertido · continuar '+(enums.stage[linkedOpportunity.stage]||'oportunidad'):'Lead convertido · crear o vincular una oportunidad'):(leadScore?.recommendation||'Se calculará al guardar el lead y registrar su primera interacción.');
  $('fields').insertAdjacentHTML('beforeend','<section class="score-insight full" aria-live="polite"><div class="score-insight-head"><strong>'+scoreLabel+'</strong><b>'+(leadScore?scoreValue+'%':'Pendiente')+'</b></div><div class="score-track"><i style="width:'+scoreValue+'%"></i></div><p>'+esc(scoreRecommendation)+'</p><small>Motor explicable v1 · Fuente: '+(esc(leadScore?.recommendation_source||'RULES_V1'))+(row.status==='CONVERTED'?' · La conversión no reinicia este histórico':'')+'</small></section>');
 }
 if(['leads','activities','opportunities','tasks','meetings','deliverables','documents'].includes(table))$('fields').insertAdjacentHTML('beforeend','<p id="relationHelp" class="full muted" role="status">Institución y contacto deben corresponder entre sí. Al cambiar de institución se actualiza la lista de contactos.</p>');
 if(table==='documents')$('fields').insertAdjacentHTML('beforeend','<p class="full muted">Cada archivo nuevo crea una versión adicional y conserva las anteriores. “Subido” no significa enviado, “firmado” no significa pagado y una factura cargada no acredita cobro.</p>');
 if(table==='activities'){
  $('fields').insertAdjacentHTML('beforeend','<section id="movementPreview" class="movement-preview full" aria-live="polite"></section><p class="full muted">Registra únicamente un movimiento que realmente ocurrió. Acción, canal y resultado son datos distintos. La próxima acción con fecha genera una tarea interna; no envía mensajes ni invitaciones.</p>');
  updateMovementPreview();
 }
 if(table==='meetings'){
  $('fields').insertAdjacentHTML('beforeend','<section id="meetingPreview" class="meeting-preview full" aria-live="polite"></section><p class="full muted">La agenda del CRM detecta cruces entre reuniones registradas. Guardar aquí no envía todavía una invitación de Google Calendar.</p>');
  updateMeetingPreview();
 }
 if(fieldsFor(table).some(f=>f.type==='datetime-local'))$('fields').insertAdjacentHTML('beforeend','<p class="full muted">Las fechas y horas se muestran en la zona horaria de este navegador y se guardan como instantes UTC.</p>');
 $('saveBtn').hidden=!writableFor(table);$('saveBtn').disabled=false;$('editor').showModal();return true;
}
function updateQuotePreview(){
 if(editTable!=='opportunities'||!canViewDashboard())return;
 const target=$('quotePreview');if(!target)return;
 const product=data.catalog_products?.find(item=>item.id===$('field-catalog_product_id').value);
 const selected=data.cost_profiles?.find(item=>item.id===$('field-cost_profile_id').value);
 if(!product||!selected){target.textContent='Selecciona producto y perfil de costos para calcular el escenario.';return;}
 try{
  const q=calculateQuote(product,selected,$('field-quantity').value,$('field-negotiated_unit_price').value,$('field-discount_pct').value);
  target.textContent='Venta neta: '+money(q.revenuePen)+' · Costo total: '+money(q.economicTotalPen)+' · Caja estimada: '+money(q.cashTotalPen)+' · Margen: '+money(q.marginPen)+(q.marginPct===null?'':' ('+q.marginPct.toFixed(1)+'%)')+'. Escenario referencial; el valor comercial guardado se mantiene en su campo.';
 }catch(error){target.textContent=error.message;}
}
async function saveRecord(event){
 event.preventDefault();const canEdit=writableFor(editTable);if(busy||loading||!canEdit)return;
 const selectedFile=editTable==='documents'?document.getElementById('field-_file')?.files?.[0]||null:null;
 if(editId&&!scopedRows(editTable).some(row=>row.id===editId))return;
 const payload={}, form=new FormData($('recordForm'));
 const original=editId?scopedRows(editTable).find(row=>row.id===editId):null;
 if(typeof $('recordForm').reportValidity==='function'&&!$('recordForm').reportValidity())return;
 for(const field of fieldsFor(editTable)){if(field.transient)continue;let value=field.type==='checkbox'?form.get(field.key)==='on':String(form.get(field.key)??'').trim();
 if(field.required&&!value&&!(assistantEditorOpportunity&&field.key==='lead_id')){$('formMsg').textContent='Completa los campos obligatorios.';return;}
 if(field.type==='number'){value=value===''?(['estimated_cost','negotiated_unit_price','target_expenses','local_cost_pen'].includes(field.key)?null:field.key==='quantity'?1:0):Number(value);if(costRateKeys.has(field.key))value=value/100;}
 else if(field.type==='datetime-local'){if(value&&!Number.isFinite(Date.parse(value))){$('formMsg').textContent='Revisa la fecha de '+field.label+'.';return;}value=value?(original?.[field.key]&&value===localDateTime(original[field.key])?original[field.key]:new Date(value).toISOString()):null;}
 else if(field.type!=='checkbox')value=value||null;payload[field.key]=value;
 }
 for(const field of fieldsFor(editTable)){if(field.transient)continue;
  const value=payload[field.key];
  if(field.options&&value&&!Object.hasOwn(field.options,value)&&value!==original?.[field.key]){$('formMsg').textContent='Selecciona una opción válida para '+field.label+'.';return;}
  if(['score','probability','quantity'].includes(field.key)&&value!==null&&!Number.isInteger(value)){$('formMsg').textContent=field.label+' debe ser un número entero.';return;}
  if(field.type==='number'&&value!==null&&(!Number.isFinite(value)||value<0||(['score','probability','discount_pct'].includes(field.key)&&value>100)||(costRateKeys.has(field.key)&&value>1)||(field.key==='quantity'&&(!Number.isInteger(value)||value<1))||(field.key==='exchange_rate'&&value<=0))){
   $('formMsg').textContent='Revisa el valor de '+field.label+'.';return;
  }
  if(field.type==='relation'&&value&&!scopedRows(relationTable(field.key)).some(row=>row.id===value)){
   $('formMsg').textContent='Selecciona un registro disponible para '+field.label+'.';return;
  }
 }
 if(editTable==='goals'&&payload.period_start>payload.period_end){$('formMsg').textContent='El fin del periodo debe ser posterior o igual al inicio.';return;}
 if(editTable==='expenses'&&payload.currency!=='PEN'){$('formMsg').textContent='Registra los gastos en soles (PEN).';return;}
 const relationshipError=editorRelationshipError(payload);if(relationshipError){$('formMsg').textContent=relationshipError;return;}
 if(assistantEditorOpportunity&&!editId&&['tasks','activities'].includes(editTable)){
  const linked=scopedRows('opportunities').find(r=>r.id===assistantEditorOpportunity);
  if(!linked||payload.institution_id!==linked.institution_id||payload.lead_id!==linked.lead_id){$('formMsg').textContent='Conserva la institución y el prospecto de la oportunidad activa.';return;}
  payload.opportunity_id=linked.id;
 }
 if(editTable==='meetings'&&payload.start_at&&payload.end_at&&Date.parse(payload.end_at)<=Date.parse(payload.start_at)){$('formMsg').textContent='La hora de fin debe ser posterior al inicio.';return;}
 if(editTable==='activities'&&!editId&&!payload.action_code){$('formMsg').textContent='Selecciona la acción realizada antes de guardar el movimiento.';return;}
 if(editTable==='activities'&&Boolean(payload.next_action)!==Boolean(payload.next_action_date)){$('formMsg').textContent='Para programar el seguimiento, completa la próxima acción y su fecha, o deja ambos campos vacíos.';return;}
 if(editTable==='documents'&&!editId&&dataSource==='live'&&!selectedFile){$('formMsg').textContent='Selecciona el archivo inicial del documento.';return;}
 if(editTable==='documents'&&selectedFile&&selectedFile.size>26214400){$('formMsg').textContent='El archivo supera el límite de 25 MB.';return;}
 busy=true;$('saveBtn').disabled=true;$('formMsg').textContent='Guardando…';
 const table=editTable,id=editId,org=profile.organization_id,userId=session.user.id,version=loadVersion;
 let createdDocumentId=null,uploadedPath=null;
 try{
 if(dataSource==='demo'){
  mutateDemo(demoData,table,id?'update':'insert',payload,{id,userId:currentActor(),org});if(table==='activities')applyLocalMovementMilestone(payload);persistDemo();loadDemo();$('editor').close();render();notice(demoSavedMessage());return;
 }
 let query;if(id){if(table!=='users'&&table!=='activities'){payload.updated_at=new Date().toISOString();}query=sb.from(databaseTable(table)).update(payload).eq('id',id).eq('organization_id',org);if(table!=='users'&&table!=='activities'&&editingVersion)query=query.eq('updated_at',editingVersion);}
 else if(table!=='users')query=sb.from(databaseTable(table)).insert({...payload,organization_id:org,created_by:userId});else throw {code:'42501'};
 const {data:saved,error}=await query.select('id').single();if(error)throw error;
 if(table==='documents'){
  createdDocumentId=saved?.id||id;
  if(selectedFile&&createdDocumentId){
   const nextVersion=Number(original?.current_version||0)+1;
   const fileName=safeStorageFileName(selectedFile.name);
   uploadedPath=org+'/'+payload.lead_id+'/'+createdDocumentId+'/v'+nextVersion+'/'+Date.now()+'-'+fileName;
   const upload=await sb.storage.from('crm-documents').upload(uploadedPath,selectedFile,{contentType:selectedFile.type||undefined,upsert:false});
   if(upload.error)throw upload.error;
   const registered=await sb.rpc('crm_register_document_version',{p_document_id:createdDocumentId,p_storage_path:uploadedPath,p_file_name:selectedFile.name,p_mime_type:selectedFile.type||null,p_size_bytes:selectedFile.size,p_status:payload.status||'DRAFT',p_notes:payload.notes||null});
   if(registered.error){await sb.storage.from('crm-documents').remove([uploadedPath]);uploadedPath=null;throw registered.error;}
  }
 }
 if(!session||session.user.id!==userId||version!==loadVersion)return;
 $('editor').close();busy=false;await reload();if(!failures[table])notice('Registro guardado correctamente.',false,2400);
 }catch(error){
  if(table==='documents'&&uploadedPath){try{await sb.storage.from('crm-documents').remove([uploadedPath]);}catch(_cleanup){}}
  if(table==='documents'&&!id&&createdDocumentId){try{await sb.from('documents').delete().eq('id',createdDocumentId).eq('organization_id',org);}catch(_cleanup){}}
  $('formMsg').textContent=errorText(error);$('formMsg').className='error';
 }
 finally{busy=false;$('saveBtn').disabled=false;render();}
}
async function authenticate(event){
 event.preventDefault();if(!sb)return;$('authBtn').disabled=true;$('authMsg').className='';$('authMsg').textContent='Procesando…';
 const email=$('email').value.trim(),password=$('password').value;
 try{let result;
 if(mode==='reset'){
 if(Date.now()<resetCooldownUntil){$('authMsg').textContent='Espera unos segundos antes de solicitar otro enlace.';return;}
 result=await sb.auth.resetPasswordForEmail(email,{redirectTo:authRedirectUrl()});if(result.error)throw result.error;
 rememberEmailChoice();startResetCooldown(60);$('authMsg').textContent='Si el correo tiene una cuenta, recibirás un enlace. Revisa también la carpeta de spam. Si el enlace abre una versión de pruebas, utiliza la opción de recuperación alternativa de abajo.';return;
 }
 if(mode==='update'){
 if(password!==$('confirmPassword').value){$('authMsg').textContent='Las contraseñas no coinciden.';return;}
 if(password.length<12){$('authMsg').textContent='Usa al menos 12 caracteres.';return;}
 const verified=await sb.auth.getUser();if(verified.error||!session||verified.data.user?.id!==session.user.id)throw {code:'invalid_token'};
 result=await sb.auth.updateUser({password});if(result.error)throw result.error;
 setRecovery(false);history.replaceState(null,'',location.pathname);$('authForm').reset();await sb.auth.signOut({scope:'local'});clearSession();setMode('login');$('email').value=email;$('authMsg').textContent='Contraseña actualizada. Ingresa y guárdala en el gestor del navegador cuando te lo ofrezca.';return;
 }
 result=mode==='login'?await sb.auth.signInWithPassword({email,password}):await sb.auth.signUp({email,password,options:{emailRedirectTo:authRedirectUrl()}});
 if(result.error)throw result.error;
 rememberEmailChoice();
 if(mode==='login'&&result.data?.session){setRecovery(false);handleAuth('SIGNED_IN',result.data.session);}
 $('authMsg').textContent=mode==='signup'?'Si el registro procede, recibirás un correo de confirmación. Después, un administrador debe vincular tu cuenta.':'';
 }catch(error){if(mode==='reset'&&(error?.status===429||error?.code==='over_email_send_rate_limit'))startResetCooldown(60);$('authMsg').className='error';$('authMsg').textContent=errorText(error);}
 finally{$('authBtn').disabled=mode==='reset'&&Date.now()<resetCooldownUntil;}
}
function startResetCooldown(seconds){
 resetCooldownUntil=Date.now()+seconds*1000;clearInterval(resetCooldownTimer);
 const update=()=>{const remaining=Math.max(0,Math.ceil((resetCooldownUntil-Date.now())/1000));if(mode==='reset')$('authBtn').textContent=remaining?'Espera '+remaining+' s':'Enviar enlace de recuperación';if(!remaining){clearInterval(resetCooldownTimer);$('authBtn').disabled=false;}};
 update();resetCooldownTimer=setInterval(update,1000);
}
function handleAuth(event,current){
 if(event==='PASSWORD_RECOVERY'){clearSession();session=current;setRecovery(true);setMode('update');hideAppSplash();return;}
 if(!current){setRecovery(false);clearSession();hideAppSplash();return;}
 if(recovery){clearSession();session=current;setMode('update');return;}
 if(session?.user.id===current.user.id){session=current;return;}
 clearSession();session=current;$('authView').hidden=true;$('appView').hidden=false;
 // Run data requests outside the auth callback lock.
 setTimeout(()=>{if(session?.user.id===current.user.id&&!recovery)reload();},0);
}

// Production integration: no passwords, tokens or customer records are stored here.
function restoreRememberedEmail(previous=''){
 let remembered='';try{remembered=localStorage.getItem(REMEMBER_EMAIL_KEY)||'';}catch(_error){}
 $('email').value=previous||remembered;$('rememberEmail').checked=!!remembered;
}
function rememberEmailChoice(){
 try{if($('rememberEmail').checked)localStorage.setItem(REMEMBER_EMAIL_KEY,$('email').value.trim());else localStorage.removeItem(REMEMBER_EMAIL_KEY);}catch(_error){}
}
function setRecovery(value){
 recovery=value;try{if(value)sessionStorage.setItem(RECOVERY_KEY,'1');else sessionStorage.removeItem(RECOVERY_KEY);}catch(_error){}
}
function readEntryRoute(){
 const query=new URLSearchParams(location.search||''),hash=new URLSearchParams((location.hash||'').slice(1));
 const lead=query.get('lead'),requested=hash.get('page');
 return {page:requested||'leads',lead:/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(lead||'')?lead:null};
}
function rememberPage(lead=null,mode='replace'){
 if(!profile||recovery)return;
 const query=new URLSearchParams(location.search||'');query.delete('lead');
 if(lead)query.set('lead',lead);
 const url=location.pathname+(query.size?'?'+query.toString():'')+'#page='+page;
 const state={xicronix:true,page,lead:lead||null};
 if(mode==='push')history.pushState(state,'',url);else history.replaceState(state,'',url);
}
function renderHistoryPage(target){
 if(!profile||recovery)return;
 let next=target||'leads';
 if(!accessible(next))next='leads';
 page=next;pageIndex=0;executiveFilter='';executiveOwner='';sellerQuickFilter='';sellerManagementSearch='';$('search').value='';
 const config=modules[page];$('filter').dataset.page=page;
 $('filter').innerHTML='<option value="">Todos los estados / tipos</option>'+Object.entries(config?.options||{}).map(([key,value])=>'<option value="'+key+'">'+value+'</option>').join('');
 if(mobileNavMode())applySidebar(true);
 render();
}
function installHistoryGuard(){
 if(!profile||recovery)return;
 const current=readEntryRoute().page||page||'leads';
 // The listener survives logout; its protective history entry may have been consumed.
 if(!historyGuardInstalled||!history.state?.xicronix||!history.state?.guard){
  history.replaceState({xicronix:true,page:current,root:true},'',location.pathname+location.search+'#page='+current);
  history.pushState({xicronix:true,page:current,guard:true},'',location.pathname+location.search+'#page='+current);
 }
 if(historyGuardInstalled)return;
 window.addEventListener('popstate',event=>{
  if(!profile||recovery)return;
  if($('caseWhatsappDialog')?.open){closeCaseWhatsapp();history.pushState({xicronix:true,page,guard:true},'',location.pathname+location.search+'#page='+page);return;}
  if($('smartMailDialog')?.open){if(!busy)$('smartMailDialog').close();history.pushState({xicronix:true,page},'',location.pathname+location.search+'#page='+page);return;}
  if($('editor')?.open){$('editor').close();history.pushState({xicronix:true,page},'',location.pathname+location.search+'#page='+page);return;}
  if($('leadDetailDialog')?.open){closeLeadDetails(false);history.pushState({xicronix:true,page},'',location.pathname+location.search+'#page='+page);return;}
  if($('attentionDialog')?.open){$('attentionDialog').close();history.pushState({xicronix:true,page},'',location.pathname+location.search+'#page='+page);return;}
  if(mobileNavMode()&&!$('appView').classList.contains('sidebar-collapsed')){applySidebar(true);history.pushState({xicronix:true,page},'',location.pathname+location.search+'#page='+page);return;}
  const target=event.state?.xicronix?event.state.page:new URLSearchParams((location.hash||'').slice(1)).get('page');
  if(!target||target===page){
    renderHistoryPage('leads');
    history.pushState({xicronix:true,page,guard:true},'',location.pathname+location.search+'#page='+page);
    return;
  }
  renderHistoryPage(target);
 });
 historyGuardInstalled=true;
}

function applyEntryRoute(){
 if(!entryRoute||!profile||loading||recovery)return;
 const route=entryRoute;entryRoute=null;
 if(route.lead){
  navigate('leads');
  if(scopedRows('leads').some(row=>row.id===route.lead))openLeadDetails(route.lead);
  else notice('No se encontró esa solicitud en tu cartera visible. Revisa el modo de trabajo y pulsa Actualizar.',true);
 }else if(route.page){navigate(route.page);const performance=new URLSearchParams(location.search).get('performance');if(page==='dashboard'&&canViewDashboard()&&Object.hasOwn(performancePages,performance))openPerformance(performance);}
}
function closeLeadDetails(updateRoute=true){
 if($('leadDetailDialog').open)$('leadDetailDialog').close();
 $('leadDetailContent').replaceChildren();
 if(updateRoute)rememberPage();
}
function openLeadDetails(id,mailId=null){
 if(loading||busy||!profile)return;
 const lead=scopedRows('leads').find(row=>row.id===id);if(!lead)return;
 const contact=(data.contacts||[]).find(row=>row.id===lead.contact_id);
 const institution=(data.institutions||[]).find(row=>row.id===lead.institution_id);
 const activities=(data.activities||[]).filter(row=>row.lead_id===id).sort((a,b)=>String(b.occurred_at||'').localeCompare(String(a.occurred_at||'')));
 const relatedMail=caseInboundMail(lead,data);
 const replyContext=caseReplyContext(lead,data,{mailId});
 const latestMail=relatedMail.find(row=>row.id===replyContext.mailId)||null;
 const tasks=sortTasksByUrgency((data.tasks||[]).filter(row=>row.lead_id===id),Date.now());
 const meetings=(data.meetings||[]).filter(row=>row.lead_id===id).sort((a,b)=>String(a.start_at||'').localeCompare(String(b.start_at||'')));
 const documents=(data.documents||[]).filter(row=>row.lead_id===id).sort((a,b)=>String(b.updated_at||'').localeCompare(String(a.updated_at||'')));
 const pending=tasks.filter(row=>!['COMPLETED','CANCELLED'].includes(row.status));
 const score=(data.scores||[]).find(row=>row.lead_id===id);
 const potential=score?Math.max(0,Math.min(100,Number(score.total_score)||0)):null;
 const urgency=commercialUrgency(tasks,meetings),potentialState=commercialPotential(score),health=commercialHealth(lead,urgency,potentialState);
 const latest=activities[0]||null;
 const responseProgress=caseResponseProgress(lead,data);
 const newestInbound=relatedMail[0]||null;
 const newestInboundAt=Date.parse(newestInbound?.received_at||newestInbound?.created_at||0)||0;
 const newestTaskAt=Math.max(0,...pending.map(row=>Date.parse(row.updated_at||row.created_at||row.due_at||0)||0));
 const inboundIsCurrent=!responseProgress.responseAccepted&&!!newestInbound&&newestInboundAt>=newestTaskAt;
 const action=responseProgress.responseAccepted?responseProgress.nextAction:inboundIsCurrent?'Revisar la respuesta de '+(contact?nameOf(contact):newestInbound.sender_name||'contacto')+' y responder según su mensaje.':nextCommercialAction(lead,tasks,meetings);
 const nextMeeting=meetings.find(row=>!['COMPLETED','CANCELLED'].includes(row.status)&&Date.parse(row.start_at)>=Date.now())||null;
 const nextTask=pending[0]||null;
 const nextDate=responseProgress.responseAccepted?responseProgress.nextDate:[nextTask?.due_at,nextMeeting?.start_at,lead.next_action_date].filter(Boolean).sort((a,b)=>Date.parse(a)-Date.parse(b))[0]||null;
 const maturity=Math.max(0,Math.min(100,Number(lead.maturity_percent)||0));
 const originalRequest=caseRequestContext(lead,data);
 const request=originalRequest.text?originalRequest:replyContext.complete&&replyContext.contextText?{text:replyContext.contextText,source:replyContext.source,at:replyContext.at}:originalRequest;
 const need=request.text||'Solicitud sin detalle registrado.';
 const evidence=activities.find(row=>row.evidence_note)?.evidence_note||'Sin evidencia comercial explícita registrada.';
 const decisionSignal=activities.find(row=>row.decision_timeline||row.budget_signal);
 const decisionContext=[decisionSignal?.decision_timeline,decisionSignal?.budget_signal].filter(Boolean).join(' · ')||'Timing y presupuesto aún no confirmados.';
 const budget=Number(lead.estimated_value)>0?money(lead.estimated_value):'Sin definir';
 const field=(label,value)=>'<div class="lead-detail-row"><dt>'+esc(label)+'</dt><dd>'+esc(value||'Sin registrar')+'</dd></div>';
 const directPhone=String(contact?.phone||institution?.phone||'').trim();
 const directEmail=String(replyContext.fromAddress||contact?.email||institution?.email||'').trim();
 const mailBody=replyContext.mailId===latestMail?.id?replyContext.contextText:'';
 const mailBodyAvailable=!!latestMail&&!!mailBody&&replyContext.complete;
 const mailContext=latestMail?'<section class="lead-situation"><header><div><small>QUÉ ESTÁ PASANDO</small><strong>'+esc(latestMail.sender_name||(contact?nameOf(contact):latestMail.from_address)||'Contacto')+' respondió por correo</strong></div><time>'+esc(date(latestMail.received_at))+'</time></header><h3>'+esc(latestMail.subject||'Correo recibido')+'</h3><div class="lead-situation-meta"><span>'+esc(latestMail.classification||'COMMERCIAL')+'</span><span>'+esc(latestMail.priority==='HIGH'?'Prioridad alta':'Requiere revisión')+'</span></div><details class="lead-original-mail" open><summary>Texto de correo disponible'+(mailBodyAvailable?' · contenido disponible':' · contenido pendiente')+'</summary><div><dl><dt>De</dt><dd>'+esc(latestMail.sender_name||(contact?nameOf(contact):''))+' &lt;'+esc(latestMail.from_address||'Remitente no acreditado')+'&gt;</dd><dt>Fecha</dt><dd>'+esc(date(latestMail.received_at))+'</dd><dt>Asunto</dt><dd>'+esc(latestMail.subject||'Sin asunto')+'</dd></dl><article class="lead-original-mail-body">'+(mailBodyAvailable?esc(mailBody):'<strong>Contenido completo pendiente de recuperación.</strong><p>Revisa el original antes de responder; el borrador no supone su contenido.</p>')+'</article></div></details></section>':'';
 const unconfirmedSend=unconfirmedMailForLead(id);
 const safeAction=unconfirmedSend.length?'Revisar el envío sin confirmación antes de volver a responder.':!responseProgress.responseAccepted&&latestMail&&!mailBodyAvailable?'Recuperar y revisar el contenido completo del correo antes de responder.':action;
 const quickActions='<section class="lead-action-center"><div class="lead-action-primary"><small>ACCIÓN RECOMENDADA</small><strong>'+esc(safeAction)+'</strong><span>'+(nextDate?'Antes de '+esc(date(nextDate)):'Sin fecha comprometida')+'</span></div><div class="lead-action-buttons">'+
  (directEmail&&writableFor('activities')?'<button type="button" class="lead-action-button primary" data-smart-mail="'+lead.id+'"'+(mailId?' data-smart-mail-inbox="'+esc(mailId)+'"':'')+(unconfirmedSend.length?' disabled title="Revisa el envío sin confirmación antes de responder"':!responseProgress.responseAccepted&&latestMail&&!mailBodyAvailable?' disabled title="Primero debe recuperarse el contenido completo del correo"':'')+'>'+(responseProgress.responseAccepted?'Escribir correo':'Responder')+'</button>':'')+
  (directPhone?'<a class="lead-action-button" href="'+esc(radarPhoneHref(directPhone))+'">Llamar</a>':'')+
  '<button type="button" class="lead-action-button" data-case-whatsapp-lead="'+esc(lead.id)+'">WhatsApp</button>'+
  (writableFor('activities')?'<button type="button" class="lead-action-button" data-activity-lead="'+lead.id+'">Registrar resultado</button>':'')+
 '</div></section>';
 const profileDetails='<details class="executive-detail"><summary>Datos del expediente</summary><div class="executive-detail-body"><dl>'+
  field('Estado',enums.status[lead.status]||lead.status)+field('Institución',institution?.name||'Pendiente de vincular')+field('Contacto',contact?nameOf(contact):'Pendiente de vincular')+
  (contact?field('Cargo',contact.job_title)+field('Correo',contact.email)+field('Teléfono',contact.phone):'')+
  field('Necesidad',need)+field('Canal de origen',enums.leadSource[lead.source]||lead.source)+field('Próxima acción',lead.next_action)+field('Fecha de seguimiento',date(lead.next_action_date))+
 '</dl></div></details>';
 const outboundMail=(data.commercial_mail_outbox||[]).filter(row=>row.lead_id===id);
 const uncertainMail=unconfirmedSend;
 const uncertaintyNotice=uncertainMail.length?'<section class="notice error" role="alert"><strong>Hay un envío sin confirmación.</strong> Revisa el proveedor antes de volver a enviar. El estado guardado por sí solo no acredita que el correo haya sido aceptado.</section>':'';
 const conversation=[...relatedMail.map(row=>({direction:'IN',at:row.received_at||row.created_at,subject:row.subject,body:caseReplyContext(lead,{...data,mail:[row]}).contextText,actor:row.sender_name||(contact?nameOf(contact):row.from_address)})),...outboundMail.map(row=>({direction:'OUT',at:row.sent_at||row.created_at,subject:row.subject,body:row.body,actor:'Xicronix',status:caseOutboundStatus(row)?.kind==='sent'?'ACEPTADO POR PROVEEDOR · ENTREGA NO CONFIRMADA':row.status==='FAILED'?'INTENTO FALLIDO':'ENVÍO SIN CONFIRMACIÓN'}))].sort((a,b)=>String(a.at||'').localeCompare(String(b.at||'')));
 const conversationDetails='<details class="executive-detail"><summary>Conversación por correo <span>'+conversation.length+'</span></summary><div class="executive-detail-body mail-thread">'+(conversation.length?conversation.map(row=>'<article class="mail-thread-message '+(row.direction==='OUT'?'outbound':'inbound')+'"><header><strong>'+esc(row.direction==='OUT'?'Xicronix → '+(contact?nameOf(contact):'Contacto'):(row.actor||'Contacto')+' → Xicronix')+'</strong><small>'+esc(date(row.at))+'</small></header><h4>'+esc(row.subject||'Sin asunto')+'</h4><p>'+esc(row.body||'Contenido no disponible')+'</p><span>'+esc(row.direction==='OUT'?row.status:'RECIBIDO')+'</span></article>').join(''):'<p class="muted">Sin correos registrados.</p>')+'</div></details>';
 const historyDetails='<details class="executive-detail"><summary>Historial CRM <span>'+activities.length+'</span></summary><div class="executive-detail-body">'+
  (activities.length?activities.map(row=>'<article class="lead-note"><div class="movement-note-head"><h4>'+esc(caseUnconfirmedMailActivity(row)?'Registro de envío sin confirmación':row.subject||MOVEMENT_ACTIONS[row.action_code]||enums.activityType[row.type]||'Movimiento')+'</h4>'+(row.action_code?'<span class="badge">'+esc(MOVEMENT_ACTIONS[row.action_code]||row.action_code)+'</span>':'')+'</div><small>'+esc(enums.activityType[row.type]||row.type)+' · '+esc(date(row.occurred_at))+'</small><p>'+esc(row.notes||row.need_summary||'Sin notas adicionales')+'</p>'+(row.milestone_after?'<p class="milestone-evidence">Hito acreditado: '+esc(milestoneLabel(row.milestone_after))+' · '+Number(row.maturity_after||0)+'%</p>':'')+'</article>').join(''):'<p class="muted">Sin movimientos registrados.</p>')+
 '</div></details>';
 const documentDetails='<details class="executive-detail"><summary>Documentos y material <span>'+documents.length+'</span></summary><div class="executive-detail-body">'+
  (documents.length?documents.map(row=>'<article class="lead-note"><strong>'+esc(row.title)+'</strong><p>'+esc(enums.documentCategory[row.category]||row.category)+' · '+esc(enums.documentStatus[row.status]||row.status)+'</p>'+(currentDocumentVersion(row.id)?'<button type="button" data-open-document="'+row.id+'">Abrir</button>':'')+'</article>').join(''):'<p class="muted">Sin documentos registrados.</p>')+
 '</div></details>';
 const planningDetails='<details class="executive-detail"><summary>Agenda y tareas <span>'+(meetings.length+tasks.length)+'</span></summary><div class="executive-detail-body"><h4>Reuniones</h4>'+
  (meetings.length?meetings.map(row=>'<article class="lead-note"><strong>'+esc(row.title)+'</strong><p>'+esc(date(row.start_at))+' · '+esc(enums.meetingMode[row.mode]||row.mode)+'</p></article>').join(''):'<p class="muted">Sin reuniones.</p>')+
  '<h4>Tareas</h4>'+(tasks.length?tasks.map(row=>'<article class="lead-note"><strong>'+esc(row.title)+'</strong><p>'+esc(enums.taskStatus[row.status]||row.status)+' · '+esc(date(row.due_at))+'</p></article>').join(''):'<p class="muted">Sin tareas.</p>')+
 '</div></details>';
 const management=writableFor('leads')?'<details class="executive-detail management"><summary>Seguimiento y cierre</summary><div class="executive-detail-body lead-master-actions"><button type="button" data-edit-lead="'+lead.id+'">Editar prospecto</button><button type="button" data-create-task-lead="'+lead.id+'">Crear tarea</button><button type="button" data-create-meeting-lead="'+lead.id+'">Agendar reunión</button><button type="button" data-create-document-lead="'+lead.id+'">Subir documento</button></div></details>':'';
 const ownerName=relationName('owner_user_id',lead)||(assignedUserId(lead)===profile?.id?profile.full_name:'')||(assignedUserId(lead)?'Responsable asignado':'Sin responsable asignado');
 const lastAccepted=responseProgress.accepted;
 const lastAction=lastAccepted&&(Date.parse(lastAccepted.at)||0)>=(Date.parse(latest?.occurred_at)||0)?'Correo aceptado por el proveedor · '+date(lastAccepted.at):latest?(/ID: no disponible/i.test(latest.evidence_note||'')?'Envío sin confirmación':latest.subject||enums.activityType[latest.type]||'Movimiento registrado')+' · '+date(latest.occurred_at):'Aún no hay acciones registradas';
 const requestSummary='<section class="case-request-detail"><header><div><small>SOLICITUD</small><h3>'+esc(institution?.name||lead.title||'Caso')+'</h3></div><span class="badge">'+esc(enums.status[lead.status]||lead.status)+'</span></header><p class="case-original-request">'+esc(need)+'</p><small>'+esc(request.source||'Sin fuente disponible')+(request.at?' · '+esc(date(request.at)):'')+'</small><dl class="case-context-grid">'+field('Responsable',ownerName)+field('Última acción',lastAction)+field('Siguiente paso',safeAction)+field('Fecha',nextDate?date(nextDate):'Pendiente de definir')+'</dl></section>';
 const followupActions=writableFor('leads')&&!(canViewDashboard()&&dataSource!=='demo')?'<section class="case-followup"><p>Enviar un correo no cierra este caso. Registra el resultado y define el próximo seguimiento, o cambia su estado al terminar.</p><button type="button" data-edit-lead="'+lead.id+'">Seguimiento o cierre</button>'+(writableFor('tasks')?'<button type="button" data-create-task-lead="'+lead.id+'">Programar seguimiento</button>':'')+'</section>':'';
 $('leadDetailTitle').textContent=institution?.name||lead.title||'Prospecto';
 const leadSubtitle=$('leadDetailSubtitle');if(leadSubtitle)leadSubtitle.textContent=(contact?nameOf(contact):'Contacto decisor pendiente')+(contact?.job_title?' · '+contact.job_title:'');
 $('leadDetailContent').innerHTML='<section class="lead-master commercial-dossier executive-dossier">'+
  uncertaintyNotice+requestSummary+mailContext+quickActions+(canViewDashboard()&&dataSource!=='demo'?renderDirectionDetail(lead,{...data,...directionData},{unavailable:directionUnavailable}):'')+followupActions+
  '<details class="executive-detail executive-indicators"><summary>Indicadores comerciales</summary><div class="executive-detail-body"><p>Avance: '+maturity+'% · '+esc(milestoneLabel(lead.commercial_milestone))+'</p><section class="executive-snapshot"><article><small>ESTADO</small><strong>'+health.label+'</strong></article><article><small>URGENCIA</small><strong>'+urgency.label+'</strong></article><article><small>POTENCIAL</small><strong>'+potentialState.label+(potentialState.value!==undefined?' · '+potentialState.value+'%':'')+'</strong></article><article><small>VALOR</small><strong>'+esc(budget)+'</strong></article></section><p class="muted">'+esc(evidence)+'</p></div></details>'+
  '<section class="executive-folders">'+profileDetails+conversationDetails+historyDetails+documentDetails+planningDetails+management+'</section>'+
 '</section>';
 rememberPage(id);$('leadDetailDialog').showModal();
}


let aiAssistant=null,aiSelected=null,assistantEditorOpportunity=null;
document.addEventListener('click',event=>{
 const b=event.target.closest?.('button');if(!b||!profile||loading||busy)return;
 if(b.dataset.directionFilter){directionFilter=b.dataset.directionFilter;renderSellerManagement();return;}
 if(b.dataset.directionAction){if(dataSource==='demo')return;closeLeadDetails(false);directionController.open({leadId:b.dataset.directionCase,action:b.dataset.directionAction,requestId:b.dataset.directionRequest,supersedesId:b.dataset.directionSupersedes});return;}
 if(b.dataset.directionQuote)directionController.openQuote(b.dataset.directionQuote,Number(b.dataset.directionQuoteRevision));
});
async function openAssistantRecord(action){
 const allowed=['tasks','activities','opportunities','contacts'];if(!allowed.includes(action.table)||!writableFor(action.table))return;
 await reload();
 const opportunityId=action.table==='opportunities'?action.id:action.initial?.opportunity_id;
 const opportunity=scopedRows('opportunities').find(r=>r.id===opportunityId);if(!opportunity){notice('La oportunidad ya no está disponible. Actualiza el contexto.',true);return;}
 const initial={...action.initial,institution_id:opportunity.institution_id,contact_id:opportunity.contact_id,lead_id:opportunity.lead_id};
 if(action.table==='activities')initial.occurred_at=new Date().toISOString();
 if(openEditor(action.table,action.id||null,initial)===false)return;
 assistantEditorOpportunity=opportunity.id;
 if(action.table==='activities'&&!opportunity.lead_id)$('field-lead_id')?.removeAttribute('required');
 $('fields').insertAdjacentHTML('beforeend','<p class="full muted">Oportunidad vinculada: '+esc(opportunity.name)+'. Revisa los datos y pulsa Guardar para registrarlos.</p>');
 closeAiAssistant();
}
function aiContextSnapshot(){
 const keys=['radar','opportunities','tasks','leads','meetings'];
 const records=dataSource==='demo'?Object.fromEntries(keys.map(k=>[k,scopedRows(k)])):{};
 const leadId=new URLSearchParams(location.hash.slice(1)).get('lead');
 const selected=$('editor')?.open?{id:editId,kind:editTable}:radarActionContext?{id:radarActionContext.id,kind:'radar'}:$('leadDetailDialog')?.open?{id:leadId,kind:'leads'}:aiSelected&&aiSelected.kind===page?aiSelected:null;
 return buildAssistantContext({page:performancePage?'performance:'+performancePage:page,module:performancePage?'Rendimiento del negocio':page==='dashboard'?'Dirección Comercial':modules[page]?.label||page,workspace,source:dataSource,records,failures,selected,filters:{search:$('search')?.value||'',status:$('filter')?.value||''}});
}
function openAiAssistant(){aiAssistant?.open();$('aiAssistantLauncher')?.setAttribute('aria-expanded','true');}
function closeAiAssistant(){aiAssistant?.close();$('aiAssistantLauncher')?.setAttribute('aria-expanded','false');}

function prepareCaseWhatsapp(button){
 if(!profile?.organization_id||!session?.user?.id||loading||busy)return;
 const actor=session.user.id,org=profile.organization_id,source=dataSource,view=workspace;
 const task=button.dataset.caseWhatsappTask?scopedRows('tasks').find(row=>String(row.id)===button.dataset.caseWhatsappTask):null;
 const radar=button.dataset.caseWhatsappRadar?scopedRows('radar').find(row=>String(row.id)===button.dataset.caseWhatsappRadar):null;
 const leadId=button.dataset.caseWhatsappLead||task?.lead_id||radar?.lead_id;
 const lead=leadId?scopedRows('leads').find(row=>String(row.id)===String(leadId)):null;
 if(leadId&&!lead){notice('El expediente ya no está disponible en tu cartera.',true);return;}
 if(button.dataset.caseWhatsappTask&&!task||button.dataset.caseWhatsappRadar&&!radar)return;
 const contactId=lead?.contact_id||task?.contact_id;
 const contact=contactId?scopedRows('contacts').find(row=>row.id===contactId):null;
 const institutionId=lead?.institution_id||task?.institution_id;
 const institution=institutionId?scopedRows('institutions').find(row=>row.id===institutionId):null;
 const safeData={...data,contacts:contact?[contact]:[],institutions:institution?[institution]:[]};
 installHistoryGuard();
 openCaseWhatsapp({lead,contact,institution,data:safeData,radar,dataSource:source,isReady:()=>!loading&&!busy,isCurrent:()=>
  session?.user?.id===actor&&profile?.organization_id===org&&dataSource===source&&workspace===view&&(loading||(
  (!lead||scopedRows('leads').some(row=>row.id===lead.id))&&(!task||scopedRows('tasks').some(row=>row.id===task.id))&&(!radar||scopedRows('radar').some(row=>row.id===radar.id))))
 });
}

async function init(){
 document.addEventListener('click',event=>{const button=event.target.closest?.('[data-case-whatsapp-lead],[data-case-whatsapp-task],[data-case-whatsapp-radar]');if(button&&profile&&session&&!loading&&!busy)prepareCaseWhatsapp(button);});
 window.setTimeout(hideAppSplash,2500);
 installVersionWatcher();

 restoreRememberedEmail();
 try{recovery=new URLSearchParams(location.hash.slice(1)).get('type')==='recovery'||sessionStorage.getItem(RECOVERY_KEY)==='1';}catch(_error){}
 $('rememberEmail').onchange=()=>{if(!$('rememberEmail').checked){try{localStorage.removeItem(REMEMBER_EMAIL_KEY);}catch(_error){}}};
 aiAssistant=createAssistant({panel:$('aiAssistantPanel'),messages:$('aiAssistantMessages'),form:$('aiAssistantForm'),input:$('aiAssistantInput'),status:$('aiAssistantStatus'),contextLabel:$('aiAssistantContext'),identity:()=>[session?.user?.id,profile?.organization_id,dataSource,workspace].join(':'),getContext:aiContextSnapshot,onAction:openAssistantRecord,send:async(payload,signal)=>{
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),55000);
  const cancel=()=>controller.abort();signal.addEventListener('abort',cancel,{once:true});
  try{
   const {data:auth}=await sb.auth.getSession();if(!auth?.session?.access_token)throw Error('AUTH_REQUIRED');
   const response=await fetch('/api/assistant',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+auth.session.access_token},body:JSON.stringify(payload),signal:controller.signal});
   const result=await response.json();if(!response.ok)throw Error(result?.error||'ASSISTANT_UNAVAILABLE');
   if(!result?.answer)throw Error('EMPTY_RESPONSE');return result;
  }catch(error){if(controller.signal.aborted)throw Error('TIMEOUT');throw error;}
  finally{clearTimeout(timeout);signal.removeEventListener('abort',cancel);}
 }});
 $('aiAssistantLauncher').onclick=openAiAssistant;$('aiAssistantMobileLauncher').onclick=openAiAssistant;$('aiAssistantClose').onclick=closeAiAssistant;
 $('aiAssistantPanel').addEventListener('keydown',event=>{if(event.key==='Escape')closeAiAssistant();});
 const activityToday=$('activityTodayBtn'),activityDate=$('activityDate');
 if(activityToday)activityToday.onclick=()=>{if(activityDate)activityDate.value=activityDayKey(new Date());renderActivityRail();};
 if(activityDate)activityDate.onchange=renderActivityRail;
 document.addEventListener('click',async event=>{const b=event.target.closest?.('[data-mail-seen]');if(!b||!profile||!session)return;const id=b.dataset.mailSeen;b.disabled=true;const {error}=await sb.from('commercial_mail_inbox').update({seen_at:new Date().toISOString(),seen_by:session.user.id,updated_at:new Date().toISOString()}).eq('id',id).eq('organization_id',profile.organization_id);if(error){b.disabled=false;notice(errorText(error),true);return;}const row=(data.mail||[]).find(x=>String(x.id)===String(id));if(row){row.seen_at=new Date().toISOString();row.seen_by=session.user.id;}renderActivityRail();});
 $('closeLeadDetail').onclick=()=>closeLeadDetails();$('closeAttention').onclick=()=>{if($('attentionDialog').open)$('attentionDialog').close();};$('closeDailyBriefing').onclick=()=>{if($('dailyBriefingDialog').open)$('dailyBriefingDialog').close();};$('closeSmartMail').onclick=()=>{if(!busy&&$('smartMailDialog').open)$('smartMailDialog').close();};
 $('smartMailDialog').addEventListener('cancel',event=>{if(busy)event.preventDefault();});
 $('smartMailDialog').addEventListener('close',rememberSmartMailDraft);
 $('leadDetailDialog').addEventListener('close',()=>{$('leadDetailContent').replaceChildren();rememberPage();});$('attentionDialog').addEventListener('close',()=>{$('attentionContent').replaceChildren();});
 initTheme();
 initSidebar();
 $('fields').addEventListener('input',()=>{updateQuotePreview();updateMeetingPreview();});
 $('fields').addEventListener('change',event=>{syncEditorRelations(event.target?.name);updateQuotePreview();updateMovementPreview();updateMeetingPreview();});
 $('adminModeBtn').onclick=()=>setWorkspace(ADMIN);$('sellerModeBtn').onclick=()=>setWorkspace(SELLER);$('entryDirectionBtn').onclick=()=>chooseWorkspaceEntry(ADMIN);$('entrySellerBtn').onclick=()=>chooseWorkspaceEntry(SELLER);renderWorkspaceControls();
 $('sidebarLiveBtn').onclick=()=>setDataSource('live');$('sidebarDemoBtn').onclick=()=>setDataSource('demo');$('resetDemoBtn').onclick=resetDemo;$('sidebarDirectionBtn').onclick=()=>setWorkspace(ADMIN);$('sidebarSellerBtn').onclick=()=>setWorkspace(SELLER);$('demoSeller').onchange=selectDemoSeller;
 $('clearRecordContext').onclick=()=>{executiveFilter='';executiveOwner='';sellerQuickFilter='';renderRecords();};
 $('closeMethod').onclick=()=>$('methodDialog').close();
 $('methodText').textContent=EXECUTIVE_METHOD;
 $('dateLabel').textContent=new Date().toLocaleDateString('es-PE',{day:'numeric',month:'long'});
 $('themeToggle').onclick=()=>applyTheme(document.documentElement.dataset.theme==='night'?'day':'night',true);
 $('sidebarToggle').onclick=event=>{event.stopPropagation();applySidebar(!$('appView').classList.contains('sidebar-collapsed'),true);};
 document.addEventListener('click',event=>{if(!mobileNavMode())return;const sidebar=$('mainSidebar');if(!sidebar||$('appView').classList.contains('sidebar-collapsed'))return;if(sidebar.contains(event.target)||event.target===$('sidebarToggle'))return;applySidebar(true);});
 document.addEventListener('click',event=>{const b=event.target.closest('button');if(!b)return;if(b.dataset.caseFilter){caseFilter=b.dataset.caseFilter;renderSellerManagement();return;}if(b.dataset.directorTarget){openDirectorInsight(b.dataset.directorTarget);return;}if(b.dataset.directorProspect){openDirectorRecord('prospects',b.dataset.directorProspect);return;}if(b.dataset.directorSignal){openDirectorRecord('radar',b.dataset.directorSignal);return;}if(b.dataset.radarPromote){promoteRadarSignal(b.dataset.radarPromote);return;}if(b.id==='refreshIntelligenceBtn'){b.disabled=true;b.classList.add('is-refreshing');refreshLiveIntelligence(true).finally(()=>{const next=$('refreshIntelligenceBtn');if(next){next.disabled=false;next.classList.remove('is-refreshing');}});return;}if(b.dataset.analyticsPeriod){setAnalyticsPeriod(b.dataset.analyticsPeriod);return;}if(b.dataset.analyticsExport!==undefined){exportAnalytics();return;}if(b.id==='brandThemeToggle'){applyTheme(document.documentElement.dataset.theme==='night'?'day':'night',true);return;}if(b.id==='ceoMethodBtn'){$('methodDialog').showModal();return;}if(b.dataset.ceoView){openExecutiveView(b.dataset.ceoView);return;}if(b.dataset.ceoSeller){openExecutiveView('won',b.dataset.ceoSeller);return;}if(b.dataset.passwordToggle){togglePassword(b);return;}if(b.dataset.sellerFilter){navigate('leads');sellerQuickFilter=b.dataset.sellerFilter;renderRecords();return;}if(b.dataset.prospectKpi){navigate('prospects');prospectDashboardFilter=b.dataset.prospectKpi==='ALL'?'':b.dataset.prospectKpi;$('filter').value='';pageIndex=0;renderRecords();return;}if(b.dataset.dailyLead){if($('dailyBriefingDialog')?.open)$('dailyBriefingDialog').close();navigate('leads');openLeadDetails(b.dataset.dailyLead);return;}
if(b.dataset.dailyPage){if($('dailyBriefingDialog')?.open)$('dailyBriefingDialog').close();navigate(b.dataset.dailyPage);return;}
if(b.dataset.page)navigate(b.dataset.page);if(b.dataset.attentionOpen){if($('attentionDialog').open)$('attentionDialog').close();openLeadDetails(b.dataset.attentionOpen);return;}if(b.dataset.openDocumentVersion){openDocumentVersion(b.dataset.openDocumentVersion);return;}if(b.dataset.openDocument){openDocumentFile(b.dataset.openDocument);return;}if(b.dataset.createDocumentLead){openDocumentForLead(b.dataset.createDocumentLead);return;}if(b.dataset.createDeliverableLead){openDeliverableForLead(b.dataset.createDeliverableLead);return;}if(b.dataset.createMeetingLead){openMeetingForLead(b.dataset.createMeetingLead);return;}if(b.dataset.leadDetail){openLeadDetails(b.dataset.leadDetail);return;}if(b.dataset.editLead){if(openEditor('leads',b.dataset.editLead))closeLeadDetails(false);return;}if(b.dataset.editActivity){if(openEditor('activities',b.dataset.editActivity))closeLeadDetails(false);return;}if(b.dataset.activityLead){if(openActivityForLead(b.dataset.activityLead)!==false)closeLeadDetails(false);return;}if(b.dataset.createTaskLead){openTaskForLead(b.dataset.createTaskLead);return;}if(b.dataset.taskLead){openLeadDetails(b.dataset.taskLead);return;}if(b.dataset.taskResponse){openActivityForLead(b.dataset.taskResponse);return;}if(b.dataset.taskModule){const row=scopedRows('tasks').find(item=>item.id===b.dataset.taskModule);if(row)openTaskModule(row);return;}if(b.dataset.taskComplete){completeTaskQuick(b.dataset.taskComplete);return;}if(b.dataset.radarLead){openLeadFromRadar(b.dataset.radarLead);return;}if(b.dataset.radarActivity){openActivityForLead(b.dataset.radarActivity);return;}if(b.dataset.editSmartContact!==undefined){const contactId=b.dataset.editSmartContact||'';const institutionId=b.dataset.editSmartInstitution||'';if($('smartMailDialog').open)$('smartMailDialog').close();if(contactId){openEditor('contacts',contactId);}else if(institutionId){openEditor('institutions',institutionId);}return;}if(b.dataset.smartUploadCategory){uploadSmartMaterial(b.dataset.smartUploadLead,b.dataset.smartUploadCategory);return;}if(b.dataset.smartMaterial){toggleSmartMaterial(b.dataset.smartMaterial);return;}if(b.dataset.smartMail){openSmartMailDraft(b.dataset.smartMail,b.dataset.smartMailInbox||null);return;}if(b.dataset.copySmartMail){copySmartMailDraft(b.dataset.copySmartMail);return;}if(b.dataset.sendSmartMail){sendSmartMailDirect(b.dataset.sendSmartMail);return;}if(b.dataset.openSmartZoho){openSmartMailInZoho(b.dataset.openSmartZoho);return;}if(b.dataset.copyZohoWebhook!==undefined){copyZohoWebhookUrl();return;}if(b.dataset.mailLead){openLeadDetails(b.dataset.mailLead,b.dataset.mailInbox||null);return;}if(b.dataset.mailReviewed){markMailReviewed(b.dataset.mailReviewed);return;}if(b.dataset.edit)openEditor(b.dataset.table,b.dataset.edit);if(b.dataset.delete)removeRecord(b.dataset.table,b.dataset.delete);if(b.dataset.mode)setMode(b.dataset.mode);});
 $('forgotBtn').onclick=()=>setMode('reset');$('backLogin').onclick=async()=>{if(recovery){await sb.auth.signOut();clearSession();setRecovery(false);}setMode('login');};
 $('radarStateForm').onsubmit=saveRadarLifecycle;
 $('radarStateClose').onclick=()=>{if(!busy){radarActionContext=null;$('radarStateDialog').close();}};
 $('radarStateDialog').addEventListener('cancel',e=>{if(busy)e.preventDefault();else radarActionContext=null;});
 $('authForm').onsubmit=authenticate;$('recordForm').onsubmit=saveRecord;$('importBtn').onclick=()=>$('importInput').click();$('importInput').onchange=importCsvFile;
 $('refreshBtn').onclick=reload;$('newBtn').onclick=()=>{if(page==='quotes'){openEditor('quotes');return;}if(canViewDashboard())openEditor(page==='dashboard'?'institutions':page);else openEditor('leads');};
 $('search').oninput=$('filter').onchange=()=>{pageIndex=0;renderRecords();};
 $('previous').onclick=()=>{pageIndex--;renderRecords();};$('next').onclick=()=>{pageIndex++;renderRecords();};$('mobileBackDashboard').onclick=()=>navigate('dashboard');
 const close=()=>{if(!busy)$('editor').close();};$('closeEditor').onclick=$('cancelEditor').onclick=close;$('editor').addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 $('logoutBtn').onclick=async()=>{const {error}=await sb.auth.signOut();if(error){notice(errorText(error),true);return;}clearSession();setMode('login');};
 $('exportBtn').onclick=()=>{if(!accessible(page)||loading||busy||failures[page])return;const columns=fieldsFor(page).filter(field=>!field.transient).map(field=>({key:field.key,label:field.label}));const rows=filtered().map(row=>Object.fromEntries(columns.map(c=>{const field=modules[page].fields.find(f=>f.key===c.key);return [c.key,field.type==='relation'?relationName(c.key,row):costRateKeys.has(c.key)?Number(row[c.key])*100:field.options?.[row[c.key]]||row[c.key]];})));const url=URL.createObjectURL(new Blob([csv(rows,columns)],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download=`xicronix-${dataSource==='demo'?'SIMULADO-':''}${page}-${new Date().toISOString().slice(0,10)}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 if(!window.supabase){$('authMsg').textContent='Xicronix no pudo cargar temporalmente el servicio de acceso. Tu conexión puede estar funcionando con normalidad. Cierra y vuelve a abrir la aplicación; si persiste, usa Actualizar.';$('authBtn').disabled=true;return;}
 let crmConfig;try{crmConfig=await crmClientConfig(location.hostname);}catch(error){$('authMsg').textContent=error.message;$('authBtn').disabled=true;hideAppSplash();return;}
 sb=window.supabase.createClient(crmConfig.url,crmConfig.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:window.localStorage,storageKey:crmConfig.storageKey}});
 sb.auth.onAuthStateChange(handleAuth);
 const params=new URLSearchParams(location.hash.slice(1));if(params.has('error')){setRecovery(false);setMode('reset');$('authMsg').textContent='El enlace de acceso venció o no es válido. Solicita uno nuevo.';history.replaceState(null,'',location.pathname);}
 if(typeof sb.auth.getSession==='function')sb.auth.getSession().then(async({data,error})=>{if(error)throw error;let current=data.session;if(current){const verified=await sb.auth.getUser();if(verified.error||!verified.data.user){await sb.auth.signOut({scope:'local'}).catch(()=>{});current=null;}}handleAuth('INITIAL_SESSION',current);}).catch(()=>{clearSession();setMode('login');$('authMsg').textContent='La sesión anterior ya no es válida. Ingresa nuevamente una vez para renovarla.';});
}
// Both the SDK's defer script and module execution finish before DOMContentLoaded.
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();


// Track wrapping/zoom so the activity rail always stays below the shared header.
const sharedHeader=document.getElementById('appHeader');
if(sharedHeader&&typeof ResizeObserver!=='undefined'){
 const headerResize=new ResizeObserver(()=>{
  const height=Math.ceil(sharedHeader.getBoundingClientRect().height);
  document.documentElement.style.setProperty('--app-header-height',height+'px');
 });
 headerResize.observe(sharedHeader);
}

