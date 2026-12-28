import {JSDOM, VirtualConsole} from 'jsdom';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {EXCLUDED_ROUTES} from './legacy-policy.mjs';
import {sharedCssHref} from './asset-version.mjs';
import {applyAccessibility} from './accessibility.mjs';
import {applyLinkRepairs} from './link-policy.mjs';
import {isRestrictiveViewportDirective} from './viewport-policy.mjs';

export const POLICY_ROUTES=[
  {path:'/privacy-policy/',title:'Privacy Policy – Slopes to Hope'},
  {path:'/terms-of-service/',title:'Terms of Service – Slopes to Hope'},
];

const footerLinks='<span class="sth-footer-links"><a href="/privacy-policy/">Privacy Policy</a><a href="/terms-of-service/">Terms of Service</a><button type="button" data-open-cookie-settings>Cookie settings</button><span>Supported by <a href="https://freeforcharity.org">Free For Charity</a></span><span>Powered by <a href="https://www.interserver.net">InterServer</a></span><a href="https://github.com/FreeForCharity/FFC-EX-slopestohope.org#manage-this-site">Manage this site</a></span>';
const footerEin='<span class="sth-footer-ein">, a 501(c)(3) nonprofit, EIN 33-4379051</span>';
const hubSpotFormsLoader='https://js-na2.hsforms.net/forms/embed/244348981.js';
const hubSpotFormIds=new Set(['9a181260-20a9-408c-8591-cca3093d7e3f','f35f941a-7978-41cc-aabc-4dc669ac9a0a','05a4b6fe-6b23-433e-bf08-e667071c8d3b','1aad6e9d-ff7b-48fc-b8be-966707d24483']);

const SITE_ORIGIN='https://slopestohope.org';
const ORGANIZATION_ID=SITE_ORIGIN+'/#organization';
const WEBSITE_ID=SITE_ORIGIN+'/#website';
const ORGANIZATION_LOGO=SITE_ORIGIN+'/wp-content/uploads/2025/06/cropped-Drew-1.png';
const DEFAULT_SHARE_IMAGE=SITE_ORIGIN+'/wp-content/uploads/2025/06/Logo-Final-scaled-e1765391207409-1024x580.png';
const PRIMARY_IMAGES=new Map([
  ['/',{url:SITE_ORIGIN+'/wp-content/uploads/2026/02/IMG_20260210_201111-scaled-e1771290868699.jpg',alt:'A group posing beside a moving truck.'}],
  ['/gallery/',{url:SITE_ORIGIN+'/wp-content/uploads/2026/08/Marriotts-Mountain-Valley-Lodge-PillowCollection.jpg',alt:'People standing beside a moving truck outside a lodge.'}],
  ['/coosummit26/',{url:SITE_ORIGIN+'/assets/coosummit26-marriott-2026.webp',alt:'Slopes to Hope collection at Marriott Vacation Club Mountain Valley Lodge'}],
]);

function upsertMeta(document,attribute,key,content){
  let meta=document.head.querySelector(`meta[${attribute}="${key}"]`);
  if(!meta){meta=document.createElement('meta');meta.setAttribute(attribute,key);document.head.appendChild(meta);}
  meta.setAttribute('content',content);
}
function applyTechnicalSeo(document,routePath){
  const canonical=SITE_ORIGIN+routePath;
  const title=document.title.trim();
  const description=document.head.querySelector('meta[name="description"]')?.content?.trim()||'';
  if(!title||!description)return;
  upsertMeta(document,'property','og:title',title);
  upsertMeta(document,'property','og:description',description);
  upsertMeta(document,'property','og:type','website');
  upsertMeta(document,'property','og:site_name','Slopes to Hope');
  const primaryImage=PRIMARY_IMAGES.get(routePath);
  const shareImage=primaryImage?.url||document.head.querySelector('meta[property="og:image"]')?.content?.trim()||DEFAULT_SHARE_IMAGE;
  const shareImageAlt=primaryImage?.alt||'Slopes to Hope';
  upsertMeta(document,'property','og:image',shareImage);
  upsertMeta(document,'property','og:image:alt',shareImageAlt);
  upsertMeta(document,'name','twitter:card','summary_large_image');
  upsertMeta(document,'name','twitter:title',title);
  upsertMeta(document,'name','twitter:description',description);
  upsertMeta(document,'name','twitter:image',shareImage);
  upsertMeta(document,'name','twitter:image:alt',shareImageAlt);
  document.head.querySelectorAll('script[type="application/ld+json"][data-sth-seo]').forEach(node=>node.remove());
  const graph=[];
  if(routePath==='/'){
    graph.push({
      '@type':'Organization',
      '@id':ORGANIZATION_ID,
      name:'Slopes to Hope',
      url:SITE_ORIGIN+'/',
      nonprofitStatus:'https://schema.org/Nonprofit501c3',
      logo:{'@type':'ImageObject','@id':SITE_ORIGIN+'/#logo',url:ORGANIZATION_LOGO,contentUrl:ORGANIZATION_LOGO,width:512,height:512},
      location:{'@type':'Place',name:'Breckenridge, Colorado'},
      areaServed:{'@type':'AdministrativeArea',name:'Colorado'},
    });
    graph.push({
      '@type':'WebSite',
      '@id':WEBSITE_ID,
      url:SITE_ORIGIN+'/',
      name:'Slopes to Hope',
      publisher:{'@id':ORGANIZATION_ID},
      inLanguage:'en-US',
    });
  }
  const page={
    '@type':'WebPage',
    '@id':canonical+'#webpage',
    url:canonical,
    name:title,
    description,
    isPartOf:{'@id':WEBSITE_ID},
    about:{'@id':ORGANIZATION_ID},
    inLanguage:'en-US',
  };
  if(primaryImage)page.primaryImageOfPage={
    '@type':'ImageObject',
    '@id':canonical+'#primaryimage',
    url:primaryImage.url,
    contentUrl:primaryImage.url,
    caption:primaryImage.alt,
    representativeOfPage:true,
  };
  graph.push(page);
  const script=document.createElement('script');
  script.type='application/ld+json';
  script.dataset.sthSeo='';
  script.textContent=JSON.stringify({'@context':'https://schema.org','@graph':graph});
  document.head.appendChild(script);
}

export function applyViewportAndHomepageInquiryPolicy(document,routePath){
  const viewport=document.head.querySelector('meta[name="viewport"]');
  if(viewport){
    const content=(viewport.getAttribute('content')||'').split(',').map(value=>value.trim()).filter(Boolean).filter(value=>!isRestrictiveViewportDirective(value));
    viewport.setAttribute('content',content.join(', '));
  }
  if(routePath==='/'){
    const destinations=new Map([
      ['Volunteer','/contact-us/?initial_inquiry=FDzWWvIE8BnvAFjK-rnd3'],
      ['Partner','/contact-us/?initial_inquiry=pLvTcP1Yx2esDFetkizjy'],
    ]);
    for(const link of document.querySelectorAll('a.elementskit-btn[href^="/contact-us/"]')){
      const destination=destinations.get(link.textContent.trim());
      if(destination)link.setAttribute('href',destination);
    }
  }
}

function serializeDocument(document){
  while(document.body.lastChild?.nodeType===3&&!document.body.lastChild.textContent.trim())document.body.lastChild.remove();
  return ('<!DOCTYPE html>\n'+document.documentElement.outerHTML+'\n').replaceAll(`<script src="${hubSpotFormsLoader}" defer=""></script>`,`<script src="${hubSpotFormsLoader}" defer></script>`);
}

export function applyConsentAndPolicyLinks(document,routePath='/'){
  applyAccessibility(document);
  applyLinkRepairs(document);
  applyViewportAndHomepageInquiryPolicy(document,routePath);
  applyTechnicalSeo(document,routePath);
  document.querySelectorAll('#google_gtagjs-js,#google_gtagjs-js-after,#leadin-script-loader-js-js,#leadin-script-loader-js-js-extra').forEach(node=>node.remove());
  document.querySelectorAll('#ea11y-widget-js-extra,#ea11y-widget-js').forEach(node=>node.remove());
  document.querySelectorAll('script:not([src])').forEach(script=>{
    if(/registerAllyAction|allyWidget:open|ea11yWidget/.test(script.textContent))script.remove();
  });
  document.querySelectorAll('link[href="//cdn.elementor.com"]').forEach(node=>node.remove());
  document.querySelectorAll('link[href]').forEach(link=>{if(/google-analytics\.com|googletagmanager\.com/.test(link.href))link.remove();});
  const formFrame=[...document.querySelectorAll('.hs-form-frame')].find(frame=>frame.dataset.portalId==='244348981'&&frame.dataset.region==='na2'&&hubSpotFormIds.has(frame.dataset.formId));
  if(formFrame){
    document.querySelectorAll('script[src^="https://js-na2.hsforms.net/forms/embed/"]').forEach(node=>node.remove());
    const loader=document.createElement('script');loader.src=hubSpotFormsLoader;loader.defer=true;formFrame.before(loader);
  }
  if(!document.querySelector('meta[property="og:image"]')){const meta=document.createElement('meta');meta.setAttribute('property','og:image');meta.setAttribute('content','https://slopestohope.org/wp-content/uploads/2025/06/Logo-Final-scaled-e1765391207409-1024x580.png');document.head.appendChild(meta);}
  const consentCssHref='/assets/consent.css?v=20261221',consentCss=document.querySelector('link[href^="/assets/consent.css"]');
  if(consentCss)consentCss.setAttribute('href',consentCssHref);else{const link=document.createElement('link');link.rel='stylesheet';link.href=consentCssHref;document.head.appendChild(link);}
  const footer=document.querySelector('.site-info .container');
  if(footer&&!footer.querySelector('.sth-footer-ein')){const links=footer.querySelector('.sth-footer-links');if(links)links.insertAdjacentHTML('beforebegin',footerEin);else footer.insertAdjacentHTML('beforeend',footerEin);}
  if(footer&&!footer.querySelector('.sth-footer-links'))footer.insertAdjacentHTML('beforeend',footerLinks);
  document.querySelectorAll('script[src="/assets/consent.js"]').forEach(node=>node.remove());
  const script=document.createElement('script');script.src='/assets/consent.js';
  const charset=document.head.querySelector('meta[charset]');
  if(charset)charset.after(script);else document.head.prepend(script);
}

function sharedChromeFromHome(html){
  const document=new JSDOM(html,{url:SITE_ORIGIN+'/',virtualConsole:new VirtualConsole()}).window.document;
  const header=document.querySelector('.site-header-wrapper')?.cloneNode(true);
  const footer=document.querySelector('#colophon.site-footer')?.cloneNode(true);
  if(!header||!footer)throw new Error('Homepage shared chrome missing');
  for(const element of header.querySelectorAll('[class]')){
    const classes=[...element.classList].filter(name=>!['current-menu-item','current_page_item','page_item'].includes(name)&&!/^page-item-\d+$/.test(name));
    element.setAttribute('class',classes.join(' '));
  }
  header.querySelectorAll('[aria-current]').forEach(element=>element.removeAttribute('aria-current'));
  const critical=document.querySelector('#litespeed-ccss')?.outerHTML;
  const custom=document.querySelector('#wp-custom-css')?.outerHTML;
  const kirki=document.querySelector('#kirki-inline-styles')?.outerHTML;
  const ucss=document.querySelector('link[href*="/wp-content/litespeed/ucss/"]')?.getAttribute('href');
  if(!critical||!custom||!kirki||!ucss)throw new Error('Homepage shared chrome styles missing');
  return {header:header.outerHTML,footer:footer.outerHTML,critical,custom,kirki,ucss};
}

const privacyBody=`<h1>Privacy Policy</h1><p><strong>Effective September 20, 2026</strong></p><p>This policy explains how information is handled when you visit the Slopes to Hope website or use services linked or embedded here.</p><h2>Information you choose to provide</h2><p>The newsletter signup and contact forms are provided by HubSpot. When you submit a form, the information you enter is sent to HubSpot for Slopes to Hope so the organization can manage subscriptions, respond to messages, and maintain related records. The fields shown on each form determine what information is requested.</p><p>Donation and fundraising links take you to third-party services, including Givebutter, RallyUp, and Colorado Gives. Those providers collect and process the information needed for their services under their own terms and privacy policies. Slopes to Hope does not collect payment-card details through this website.</p><h2>Analytics and cookies</h2><p>This website uses Google Analytics through Google tag <code>GT-MKTP8299</code> (measurement ID <code>G-XEWDW3TYVZ</code>), HubSpot analytics, and Cloudflare Real User Monitoring (RUM) performance measurement. Where prior consent is required, optional analytics remains off until you accept it. Elsewhere, optional analytics is enabled by default and can be turned off at any time using “Cookie settings” in the footer.</p><p>For visitors without a saved preference, the site uses Cloudflare's same-origin country signal to choose between the prior-consent and default-on experiences. If that signal cannot be resolved, optional analytics remains off and the consent prompt is shown. When analytics is declined, the site suppresses optional Google Analytics, HubSpot analytics, and Cloudflare RUM reporting. An explicit choice is stored in your browser's local storage and in a first-party <code>sth_analytics</code> preference cookie so it can also be honored at the network layer. Embedded forms and third-party content may use their own cookies or similar technologies when they load or when you interact with them.</p><h2>Hosting and third-party content</h2><p>The site is hosted using GitHub Pages and delivered through Cloudflare. Hosting and network providers may process routine technical information, such as IP addresses, request details, browser information, timestamps, and security logs, to deliver and protect the site.</p><p>The site also links to or embeds services such as Google Maps, Instagram, Facebook, and other third-party websites. Those services receive information according to their own practices when their content loads or when you follow a link.</p><h2>Choices and contact</h2><p>You can turn analytics off or back on through the footer, avoid submitting forms, and choose whether to visit third-party services. Newsletter messages should provide the applicable subscription-management options.</p><p>For questions about this policy or information submitted to Slopes to Hope, email <a href="mailto:drew@slopestohope.org">drew@slopestohope.org</a> or use the <a href="/contact-us/">contact page</a>.</p><p>This policy may be updated as the website and its services change. The effective date above identifies the current version.</p>`;
const termsBody=`<h1>Terms of Service</h1><p><strong>Effective September 19, 2026</strong></p><p>These terms apply to use of the Slopes to Hope website. By using the site, you agree to these terms.</p><h2>Informational website</h2><p>This website provides general information about Slopes to Hope, its mission, activities, partners, and ways to support or contact the organization. Content may be corrected or updated as circumstances change.</p><h2>Third-party services and links</h2><p>The site links to or embeds services operated by others, including HubSpot, Givebutter, RallyUp, Colorado Gives, Google Maps, Instagram, Facebook, and other third-party websites. Those services are governed by their own terms and policies. Slopes to Hope does not control their availability, content, or data practices.</p><h2>Donations</h2><p>Donation and fundraising transactions are handled through the third-party provider selected by the visitor. Any transaction is subject to that provider's checkout information, terms, privacy policy, and confirmation process. This website does not directly process payment-card information.</p><h2>Site content</h2><p>Site text, designs, logos, photographs, and other materials may be protected by copyright, trademark, or other rights. You may view the site and share links to it for personal and informational purposes. Contact Slopes to Hope before reusing site content beyond uses allowed by law. Third-party materials remain subject to their respective owners' rights.</p><h2>Availability and responsibility</h2><p>The site is provided for general informational use. Slopes to Hope does not promise that every page, link, embed, or third-party service will always be available or error-free. To the extent permitted by applicable law, Slopes to Hope is not responsible for losses caused by reliance on site content or by third-party services outside its control.</p><h2>Changes and contact</h2><p>These terms may be updated as the website changes. The effective date above identifies the current version. For questions, email <a href="mailto:drew@slopestohope.org">drew@slopestohope.org</a> or use the <a href="/contact-us/">contact page</a>.</p>`;

function policyHtml(route,body,chrome){
  const description=route.path==='/privacy-policy/'?'Read how Slopes to Hope handles website analytics, cookies, forms, and third-party services.':'Review the terms that apply when using the Slopes to Hope website and linked third-party services.';
  const raw=`<!doctype html><html lang="en-US"><head><meta charset="utf-8"><script src="/assets/consent.js"></script><meta name="viewport" content="width=device-width,initial-scale=1"><title>${route.title}</title><meta name="description" content="${description}"><meta name="robots" content="max-image-preview:large"><link rel="canonical" href="https://slopestohope.org${route.path}"><meta property="og:url" content="https://slopestohope.org${route.path}"><meta property="og:description" content="${description}"><meta property="og:image" content="https://slopestohope.org/wp-content/uploads/2025/06/Logo-Final-scaled-e1765391207409-1024x580.png">${chrome.critical}<link rel="stylesheet" href="${chrome.ucss}">${chrome.custom}${chrome.kirki}<link rel="stylesheet" href="${sharedCssHref()}"><link rel="stylesheet" href="/assets/policy.css"><link rel="stylesheet" href="/assets/consent.css?v=20261221"></head><body class="sth-policy-page wp-custom-logo wp-theme-buddyx layout-boxed"><div id="page" class="site"><a class="skip-link screen-reader-text" href="#primary">Skip to content</a>${chrome.header}<main id="primary" class="sth-policy-main">${body}</main>${chrome.footer}</div><div class="mobile-menu-close"></div><script src="/assets/static-compat.js"></script></body></html>`;
  const document=new JSDOM(raw,{url:SITE_ORIGIN+route.path,virtualConsole:new VirtualConsole()}).window.document;
  applyTechnicalSeo(document,route.path);
  return serializeDocument(document);
}

export async function applyReleasePolicy(root='public'){
  const inventory=JSON.parse(await readFile('migration/inventory.json','utf8'));
  for(const route of inventory.routes.filter(route=>!EXCLUDED_ROUTES.has(route.path))){
    const file=resolve(root,'.'+route.path,'index.html');
    const document=new JSDOM(await readFile(file,'utf8'),{url:'https://slopestohope.org'+route.path,virtualConsole:new VirtualConsole()}).window.document;
    applyConsentAndPolicyLinks(document,route.path);
    await writeFile(file,serializeDocument(document));
  }
  const chrome=sharedChromeFromHome(await readFile(resolve(root,'index.html'),'utf8'));
  for(const [route,body] of [[POLICY_ROUTES[0],privacyBody],[POLICY_ROUTES[1],termsBody]]){
    const dir=resolve(root,'.'+route.path);await mkdir(dir,{recursive:true});await writeFile(resolve(dir,'index.html'),policyHtml(route,body,chrome));
  }
}

if(process.argv[1]&&resolve(process.argv[1])===resolve('tools/release-policy.mjs'))await applyReleasePolicy();
