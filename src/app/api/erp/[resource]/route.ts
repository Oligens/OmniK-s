import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { withDemoTenant, DEMO_COMPANY_ID, DEMO_USER_ID } from "@/lib/demo-tenant";

type Ctx = { params: Promise<{ resource: string }> };
const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
const n = (v: unknown) => Number(v || 0);
const s = (v: unknown) => String(v ?? "").trim();
const paymentMethod = (v: unknown) => { const value=s(v).toLowerCase(); return value.includes("mobile")||value.includes("moncash")||value.includes("natcash") ? "mobile_money" : value.includes("bank")||value.includes("virement") ? "bank_transfer" : value.includes("card")||value.includes("carte") ? "card" : value.includes("cheque")||value.includes("chèque") ? "cheque" : value.includes("cash")||value.includes("espèce")||value.includes("espece") ? "cash" : "other"; };

async function context(client: PoolClient) {
  const [loc, warehouse, session, user] = await Promise.all([
    client.query("SELECT id FROM locations WHERE company_id=$1 AND is_default=true ORDER BY created_at LIMIT 1",[DEMO_COMPANY_ID]),
    client.query("SELECT id FROM warehouses WHERE company_id=$1 AND is_active=true ORDER BY code LIMIT 1",[DEMO_COMPANY_ID]),
    client.query("SELECT id FROM cash_sessions WHERE company_id=$1 AND status='open' ORDER BY opened_at DESC LIMIT 1",[DEMO_COMPANY_ID]),
    client.query("SELECT id FROM app_users WHERE id=$1",[DEMO_USER_ID]),
  ]);
  return { locationId:loc.rows[0]?.id, warehouseId:warehouse.rows[0]?.id, cashSessionId:session.rows[0]?.id, userId:user.rows[0]?.id };
}

async function list(client: PoolClient, resource: string) {
  switch(resource) {
    case "clients": return (await client.query("SELECT id,customer_code AS code,display_name AS name,phone,email,billing_address AS address,credit_limit AS balance,is_active FROM customers WHERE company_id=$1 ORDER BY created_at DESC",[DEMO_COMPANY_ID])).rows;
    case "fournisseurs": return (await client.query("SELECT id,supplier_code AS code,display_name AS name,phone,email,address,is_active FROM suppliers WHERE company_id=$1 ORDER BY created_at DESC",[DEMO_COMPANY_ID])).rows;
    case "produits": return (await client.query("SELECT id,sku,name,description,unit_code AS unit,sale_price AS price,purchase_cost AS cost,(tax_rate*100) AS tax,track_inventory,is_active FROM products WHERE company_id=$1 ORDER BY created_at DESC",[DEMO_COMPANY_ID])).rows;
    case "ventes": return (await client.query(`SELECT s.id,s.document_number AS number,s.sold_at AS date,s.status,s.subtotal,s.discount_total AS discount,s.tax_total AS tax,s.grand_total AS total,s.amount_paid AS paid,s.currency_code AS currency,c.display_name AS customer
      FROM sales s LEFT JOIN customers c ON c.id=s.customer_id AND c.company_id=s.company_id WHERE s.company_id=$1 ORDER BY s.sold_at DESC`,[DEMO_COMPANY_ID])).rows;
    case "achats": return (await client.query(`SELECT p.id,p.document_number AS number,p.purchased_at AS date,p.status,p.subtotal,p.tax_total AS tax,p.grand_total AS total,p.amount_paid AS paid,s.display_name AS supplier
      FROM purchases p JOIN suppliers s ON s.id=p.supplier_id AND s.company_id=p.company_id WHERE p.company_id=$1 ORDER BY p.purchased_at DESC`,[DEMO_COMPANY_ID])).rows;
    case "stocks": return (await client.query(`SELECT sm.product_id AS id,p.sku,p.name AS product,w.name AS warehouse,
      SUM(sm.quantity_delta) AS quantity,MAX(sm.occurred_at) AS date
      FROM stock_movements sm JOIN products p ON p.id=sm.product_id AND p.company_id=sm.company_id
      JOIN warehouses w ON w.id=sm.warehouse_id AND w.company_id=sm.company_id
      WHERE sm.company_id=$1 GROUP BY sm.product_id,p.sku,p.name,w.name ORDER BY p.name`,[DEMO_COMPANY_ID])).rows;
    case "caisse": return (await client.query(`SELECT m.id,m.occurred_at AS date,m.direction AS type,m.description,m.reference,m.payment_method AS method,m.amount,m.currency_code AS currency,m.movement_type AS category
      FROM cash_movements m WHERE m.company_id=$1 ORDER BY m.occurred_at DESC`,[DEMO_COMPANY_ID])).rows;
    case "comptabilite": return (await client.query(`SELECT e.id,e.entry_number AS number,e.entry_date AS date,e.description,e.status,j.name AS journal,
      COALESCE(SUM(l.debit),0) AS debit,COALESCE(SUM(l.credit),0) AS credit
      FROM journal_entries e JOIN journals j ON j.id=e.journal_id AND j.company_id=e.company_id
      LEFT JOIN journal_entry_lines l ON l.journal_entry_id=e.id AND l.company_id=e.company_id
      WHERE e.company_id=$1 GROUP BY e.id,j.name ORDER BY e.entry_date DESC,e.created_at DESC`,[DEMO_COMPANY_ID])).rows;
    case "etablissements": return (await client.query("SELECT id,code,name,address,phone,is_active FROM locations WHERE company_id=$1 ORDER BY created_at",[DEMO_COMPANY_ID])).rows;
    case "employes": return (await client.query("SELECT id,employee_code AS code,full_name AS name,job_title AS position,phone,email,salary,currency_code AS currency,employment_status AS status,hired_at AS date FROM employees WHERE company_id=$1 ORDER BY created_at DESC",[DEMO_COMPANY_ID])).rows;
    case "parametres": return (await client.query("SELECT id,legal_name AS company,trade_name,tax_identifier AS \"taxId\",functional_currency_code AS currency,timezone FROM companies WHERE id=$1",[DEMO_COMPANY_ID])).rows;
    case "rapports": {
      const q=await client.query(`SELECT
        (SELECT COALESCE(SUM(grand_total),0) FROM sales WHERE company_id=$1 AND status='posted') AS sales_total,
        (SELECT COALESCE(SUM(grand_total),0) FROM purchases WHERE company_id=$1 AND status='posted') AS purchases_total,
        (SELECT COALESCE(SUM(CASE WHEN direction='in' THEN amount ELSE -amount END),0) FROM cash_movements WHERE company_id=$1) AS cash_balance,
        (SELECT COUNT(*) FROM products WHERE company_id=$1 AND is_active=true) AS products_count`,[DEMO_COMPANY_ID]);
      return q.rows;
    }
    default: return null;
  }
}

export async function GET(_request: NextRequest, {params}: Ctx) {
  const {resource}=await params;
  try {
    const rows=await withDemoTenant(client=>list(client,resource));
    if(rows===null) return fail("Module non raccordé à Neon.",404);
    return NextResponse.json({data:rows});
  } catch(error) {
    console.error("OmniKes GET",resource,error);
    return fail(error instanceof Error?error.message:"Erreur de lecture Neon",500);
  }
}

export async function POST(request: NextRequest, {params}: Ctx) {
  const {resource}=await params;
  let body: Record<string, any>;
  try { body=await request.json(); } catch { return fail("Corps JSON invalide."); }
  try {
    const result=await withDemoTenant(async client=>{
      const ctx=await context(client);
      if(!ctx.locationId || !ctx.userId) throw new Error("Configuration initiale de l'entreprise incomplète.");
      if(resource==="clients") {
        const r=await client.query(`INSERT INTO customers(company_id,customer_code,display_name,phone,email,billing_address,credit_limit)
          VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`,[DEMO_COMPANY_ID,s(body.code)||null,s(body.name),s(body.phone)||null,s(body.email)||null,s(body.address)||null,n(body.balance)]);
        return r.rows[0];
      }
      if(resource==="fournisseurs") {
        const r=await client.query(`INSERT INTO suppliers(company_id,supplier_code,display_name,phone,email,address)
          VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,[DEMO_COMPANY_ID,s(body.code)||null,s(body.name),s(body.phone)||null,s(body.email)||null,s(body.address)||null]);
        return r.rows[0];
      }
      if(resource==="produits") {
        const r=await client.query(`INSERT INTO products(company_id,sku,name,description,unit_code,sale_price,purchase_cost,tax_rate,track_inventory)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
          [DEMO_COMPANY_ID,s(body.sku)||null,s(body.name),s(body.description)||null,s(body.unit)||"unit",n(body.price),n(body.cost),n(body.tax)/100,body.track_inventory!==false]);
        return r.rows[0];
      }
      if(resource==="ventes") {
        if(!ctx.cashSessionId) throw new Error("Aucune session de caisse ouverte.");
        const product=await client.query("SELECT id,name,sale_price,tax_rate,track_inventory FROM products WHERE company_id=$1 AND (id::text=$2 OR sku=$2 OR name ILIKE $3) AND is_active=true",[DEMO_COMPANY_ID,s(body.productId)||s(body.product),s(body.productId)||s(body.product)]);
        if(!product.rowCount) throw new Error("Sélectionnez un produit existant.");
        const p=product.rows[0], qty=n(body.quantity)||1, price=n(body.unitPrice)||Number(p.sale_price), discount=n(body.discount), tax=n(body.tax);
        const subtotal=qty*price, total=Math.max(0,subtotal-discount+tax), paid=Math.min(total,Math.max(0,n(body.paid)));
        if(total<=0) throw new Error("Le total de la vente doit être supérieur à zéro.");
        const customerLookup=s(body.customerId)||s(body.customer);
        const customerResult=customerLookup?await client.query("SELECT id FROM customers WHERE company_id=$1 AND (id::text=$2 OR display_name ILIKE $3) LIMIT 1",[DEMO_COMPANY_ID,customerLookup,customerLookup]):{rows:[]};
        const customerId=customerResult.rows[0]?.id||null;
        const h=await client.query(`INSERT INTO sales(company_id,location_id,customer_id,cash_session_id,document_number,currency_code,subtotal,discount_total,tax_total,grand_total,functional_total,amount_paid,status,sold_at,created_by,posted_at,notes)
          VALUES($1,$2,$3,$4,$5,'HTG',$6,$7,$8,$9,$9,$10,'posted',COALESCE($11::timestamptz,now()),$12,now(),$13) RETURNING id,document_number AS number`,
          [DEMO_COMPANY_ID,ctx.locationId,customerId,ctx.cashSessionId,s(body.number)||`VTE-${Date.now()}`,subtotal,discount,tax,total,paid,body.date||null,ctx.userId,s(body.description)||null]);
        const saleId=h.rows[0].id;
        await client.query(`INSERT INTO sale_lines(company_id,sale_id,product_id,description,quantity,unit_price,discount_amount,tax_amount,line_total)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[DEMO_COMPANY_ID,saleId,p.id,p.name,qty,price,discount,tax,total]);
        if(p.track_inventory) await client.query(`INSERT INTO stock_movements(company_id,warehouse_id,product_id,movement_type,quantity_delta,unit_cost,currency_code,source_type,source_id,created_by)
          VALUES($1,$2,$3,'sale_issue',$4,$5,'HTG','sale',$6,$7)`,[DEMO_COMPANY_ID,ctx.warehouseId,p.id,-qty,n(body.unitCost),saleId,ctx.userId]);
        if(paid>0) await client.query(`INSERT INTO cash_movements(company_id,cash_session_id,direction,movement_type,description,reference,payment_method,currency_code,amount,source_type,source_id,created_by)
          VALUES($1,$2,'in','sale_receipt',$3,$4,$5,'HTG',$6,'sale',$7,$8)`,[DEMO_COMPANY_ID,ctx.cashSessionId,`Encaissement vente ${h.rows[0].number}`,h.rows[0].number,paymentMethod(body.method),paid,saleId,ctx.userId]);
        if(paid>0 && customerId) await client.query(`INSERT INTO customer_payments(company_id,customer_id,sale_id,cash_session_id,payment_number,payment_method,currency_code,exchange_rate,amount,functional_amount,status,received_by)
          VALUES($1,$2,$3,$4,$5,$6,'HTG',1,$7,$7,'posted',$8)`,
          [DEMO_COMPANY_ID,customerId,saleId,ctx.cashSessionId,`ENC-${h.rows[0].number}`,paymentMethod(body.method),paid,ctx.userId]);
        await createAutoEntry(client,{kind:"sale",sourceId:saleId,number:h.rows[0].number,date:body.date,amount:total,paid,journalCode:"VT"});
        return {id:saleId,number:h.rows[0].number,total};
      }
      if(resource==="achats") {
        if(!ctx.cashSessionId) throw new Error("Aucune session de caisse ouverte.");
        const supplierLookup=s(body.supplierId)||s(body.supplier);
        const supplierResult=await client.query("SELECT id FROM suppliers WHERE company_id=$1 AND (id::text=$2 OR display_name ILIKE $3) LIMIT 1",[DEMO_COMPANY_ID,supplierLookup,supplierLookup]);
        const supplierId=supplierResult.rows[0]?.id;
        const product=await client.query("SELECT id,name,purchase_cost FROM products WHERE company_id=$1 AND (id::text=$2 OR sku=$2 OR name ILIKE $3) AND is_active=true",[DEMO_COMPANY_ID,s(body.productId)||s(body.product),s(body.productId)||s(body.product)]);
        if(!supplierId || !product.rowCount) throw new Error("Sélectionnez un fournisseur et un produit existants.");
        const p=product.rows[0], qty=n(body.quantity)||1, cost=n(body.unitCost)||Number(p.purchase_cost), tax=n(body.tax), subtotal=qty*cost,total=subtotal+tax,paid=Math.min(total,Math.max(0,n(body.paid)));
        if(total<=0) throw new Error("Le total de l'achat doit être supérieur à zéro.");
        const h=await client.query(`INSERT INTO purchases(company_id,location_id,supplier_id,document_number,supplier_invoice_number,currency_code,subtotal,tax_total,grand_total,amount_paid,status,purchased_at,created_by,posted_at)
          VALUES($1,$2,$3,$4,$5,'HTG',$6,$7,$8,$9,'posted',COALESCE($10::timestamptz,now()),$11,now()) RETURNING id,document_number AS number`,
          [DEMO_COMPANY_ID,ctx.locationId,supplierId,s(body.number)||`ACH-${Date.now()}`,s(body.supplierInvoice)||null,subtotal,tax,total,paid,body.date||null,ctx.userId]);
        const purchaseId=h.rows[0].id;
        await client.query(`INSERT INTO purchase_lines(company_id,purchase_id,product_id,description,quantity,unit_cost,tax_amount,line_total)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,[DEMO_COMPANY_ID,purchaseId,p.id,p.name,qty,cost,tax,total]);
        if(body.track_inventory!==false) await client.query(`INSERT INTO stock_movements(company_id,warehouse_id,product_id,movement_type,quantity_delta,unit_cost,currency_code,source_type,source_id,created_by)
          VALUES($1,$2,$3,'purchase_receipt',$4,$5,'HTG','purchase',$6,$7)`,[DEMO_COMPANY_ID,ctx.warehouseId,p.id,qty,cost,purchaseId,ctx.userId]);
        if(paid>0) await client.query(`INSERT INTO cash_movements(company_id,cash_session_id,direction,movement_type,description,reference,payment_method,currency_code,amount,source_type,source_id,created_by)
          VALUES($1,$2,'out','supplier_payment',$3,$4,$5,'HTG',$6,'purchase',$7,$8)`,[DEMO_COMPANY_ID,ctx.cashSessionId,`Paiement achat ${h.rows[0].number}`,h.rows[0].number,paymentMethod(body.method),paid,purchaseId,ctx.userId]);
        if(paid>0) await client.query(`INSERT INTO supplier_payments(company_id,supplier_id,purchase_id,payment_number,payment_method,currency_code,exchange_rate,amount,functional_amount,status,paid_by)
          VALUES($1,$2,$3,$4,$5,'HTG',1,$6,$6,'posted',$7)`,
          [DEMO_COMPANY_ID,supplierId,purchaseId,`DEC-${h.rows[0].number}`,paymentMethod(body.method),paid,ctx.userId]);
        await createAutoEntry(client,{kind:"purchase",sourceId:purchaseId,number:h.rows[0].number,date:body.date,amount:total,paid,journalCode:"AC"});
        return {id:purchaseId,number:h.rows[0].number,total};
      }
      if(resource==="stocks") {
        const productLookup=s(body.productId)||s(body.product), qty=n(body.quantity), type=s(body.type)||"adjustment_in";
        const productResult=await client.query("SELECT id,purchase_cost FROM products WHERE company_id=$1 AND (id::text=$2 OR sku=$2 OR name ILIKE $3) LIMIT 1",[DEMO_COMPANY_ID,productLookup,productLookup]);
        const productId=productResult.rows[0]?.id;
        if(!productId||!ctx.warehouseId||qty<=0) throw new Error("Produit, entrepôt et quantité positive obligatoires.");
        const allowed=["opening","purchase_receipt","sale_issue","customer_return","supplier_return","adjustment_in","adjustment_out","transfer_in","transfer_out"];
        if(!allowed.includes(type)) throw new Error("Type de mouvement de stock invalide.");
        const out=["sale_issue","supplier_return","adjustment_out","transfer_out"].includes(type);
        const r=await client.query(`INSERT INTO stock_movements(company_id,warehouse_id,product_id,movement_type,quantity_delta,unit_cost,currency_code,source_type,source_id,created_by)
          VALUES($1,$2,$3,$4,$5,$6,'HTG','manual',gen_random_uuid(),$7) RETURNING id`,
          [DEMO_COMPANY_ID,ctx.warehouseId,productId,type,out?-qty:qty,n(body.unitCost)||Number(productResult.rows[0].purchase_cost),ctx.userId]);
        return r.rows[0];
      }
      if(resource==="caisse") {
        if(!ctx.cashSessionId) throw new Error("Aucune session de caisse ouverte.");
        const direction=s(body.type).toLowerCase().includes("sortie")||s(body.type)==="out"?"out":"in";
        const r=await client.query(`INSERT INTO cash_movements(company_id,cash_session_id,direction,movement_type,description,reference,payment_method,currency_code,amount,created_by)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
          [DEMO_COMPANY_ID,ctx.cashSessionId,direction,s(body.category)||(direction==="in"?"deposit":"expense"),s(body.description),s(body.reference)||null,paymentMethod(body.method),(s(body.currency).toUpperCase()==="USD"?"USD":"HTG"),n(body.amount),ctx.userId]);
        return r.rows[0];
      }
      if(resource==="comptabilite") {
        const debit=n(body.debit),credit=n(body.credit);
        if(debit<=0||credit<=0||Math.abs(debit-credit)>0.0001) throw new Error("Une écriture équilibrée exige un débit et un crédit de même montant.");
        const journal=await client.query("SELECT id FROM journals WHERE company_id=$1 AND code=$2",[DEMO_COMPANY_ID,s(body.journalCode)||"OD"]);
        const period=await client.query("SELECT id FROM accounting_periods WHERE company_id=$1 AND $2::date BETWEEN starts_on AND ends_on LIMIT 1",[DEMO_COMPANY_ID,body.date||new Date().toISOString().slice(0,10)]);
        const accounts=await client.query("SELECT id,code FROM accounts WHERE company_id=$1 AND code=ANY($2::text[])",[DEMO_COMPANY_ID,[s(body.accountDebit),s(body.accountCredit)]]);
        const debitAccount=accounts.rows.find(x=>x.code===s(body.accountDebit)),creditAccount=accounts.rows.find(x=>x.code===s(body.accountCredit));
        if(!journal.rowCount||!period.rowCount||!debitAccount||!creditAccount) throw new Error("Journal, période ou comptes comptables introuvables.");
        const entry=await client.query(`INSERT INTO journal_entries(company_id,journal_id,accounting_period_id,entry_number,entry_date,description,currency_code,status,created_by,posted_by,posted_at)
          VALUES($1,$2,$3,$4,$5,$6,'HTG','posted',$7,$7,now()) RETURNING id`,
          [DEMO_COMPANY_ID,journal.rows[0].id,period.rows[0].id,s(body.number)||`OD-${Date.now()}`,body.date||new Date().toISOString().slice(0,10),s(body.description),ctx.userId]);
        await client.query(`INSERT INTO journal_entry_lines(company_id,journal_entry_id,account_id,description,debit,credit,debit_functional,credit_functional)
          VALUES($1,$2,$3,$4,$5,0,$5,0),($1,$2,$6,$4,0,$7,0,$7)`,
          [DEMO_COMPANY_ID,entry.rows[0].id,debitAccount.id,s(body.description),debit,creditAccount.id,credit]);
        return {id:entry.rows[0].id};
      }
      if(resource==="employes") {
        const r=await client.query("INSERT INTO employees(company_id,employee_code,full_name,job_title,phone,email,salary,currency_code,employment_status,hired_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id",
          [DEMO_COMPANY_ID,s(body.code)||null,s(body.name),s(body.position)||null,s(body.phone)||null,s(body.email)||null,n(body.salary),s(body.currency)||"HTG",s(body.status)||"active",body.date||null]);
        return r.rows[0];
      }
      if(resource==="etablissements") {
        const r=await client.query(`INSERT INTO locations(company_id,code,name,address,phone,is_default) VALUES($1,$2,$3,$4,$5,false) RETURNING id`,
          [DEMO_COMPANY_ID,s(body.code)||`SITE-${Date.now()}`,s(body.name),s(body.address)||null,s(body.phone)||null]);
        return r.rows[0];
      }
      if(resource==="parametres") {
        await client.query("UPDATE companies SET legal_name=$2,trade_name=$3,tax_identifier=$4,functional_currency_code=$5,updated_at=now() WHERE id=$1",
          [DEMO_COMPANY_ID,s(body.company)||"OmniKès",s(body.trade_name)||null,s(body.taxId)||null,s(body.currency)||"HTG"]);
        return {id:DEMO_COMPANY_ID};
      }
      throw new Error("Ce module n'est pas encore raccordé à Neon.");
    });
    return NextResponse.json({data:result}, {status:201});
  } catch(error) {
    console.error("OmniKes POST",resource,error);
    return fail(error instanceof Error?error.message:"Erreur d'écriture Neon",500);
  }
}

async function createAutoEntry(client: PoolClient, input:{kind:"sale"|"purchase";sourceId:string;number:string;date?:string;amount:number;paid:number;journalCode:string}) {
  const journal=await client.query("SELECT id FROM journals WHERE company_id=$1 AND code=$2",[DEMO_COMPANY_ID,input.journalCode]);
  const period=await client.query("SELECT id FROM accounting_periods WHERE company_id=$1 AND $2::date BETWEEN starts_on AND ends_on LIMIT 1",[DEMO_COMPANY_ID,input.date||new Date().toISOString().slice(0,10)]);
  if(!journal.rowCount||!period.rowCount) throw new Error("Journal ou période comptable introuvable.");
  const entry=await client.query(`INSERT INTO journal_entries(company_id,journal_id,accounting_period_id,entry_number,entry_date,description,source_type,source_id,currency_code,status,created_by,posted_by,posted_at)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,'HTG','posted',$9,$9,now()) RETURNING id`,
    [DEMO_COMPANY_ID,journal.rows[0].id,period.rows[0].id,`AUTO-${input.number}`,input.date||new Date().toISOString().slice(0,10),input.kind==="sale"?"Vente "+input.number:"Achat "+input.number,input.kind,input.sourceId,DEMO_USER_ID]);
  const accountCodes=input.kind==="sale"?["1000","1100","4000"]:["5000","2000","1000"];
  const a=await client.query("SELECT id,code FROM accounts WHERE company_id=$1 AND code=ANY($2::text[])",[DEMO_COMPANY_ID,accountCodes]);
  const byCode=Object.fromEntries(a.rows.map(x=>[x.code,x.id]));
  const outstanding=Math.max(0,input.amount-input.paid);
  if(input.kind==="sale") {
    if(input.paid>0) await client.query("INSERT INTO journal_entry_lines(company_id,journal_entry_id,account_id,debit,debit_functional) VALUES($1,$2,$3,$4,$4)",[DEMO_COMPANY_ID,entry.rows[0].id,byCode["1000"],input.paid]);
    if(outstanding>0) await client.query("INSERT INTO journal_entry_lines(company_id,journal_entry_id,account_id,debit,debit_functional) VALUES($1,$2,$3,$4,$4)",[DEMO_COMPANY_ID,entry.rows[0].id,byCode["1100"],outstanding]);
    await client.query("INSERT INTO journal_entry_lines(company_id,journal_entry_id,account_id,credit,credit_functional) VALUES($1,$2,$3,$4,$4)",[DEMO_COMPANY_ID,entry.rows[0].id,byCode["4000"],input.amount]);
  } else {
    await client.query("INSERT INTO journal_entry_lines(company_id,journal_entry_id,account_id,debit,debit_functional) VALUES($1,$2,$3,$4,$4)",[DEMO_COMPANY_ID,entry.rows[0].id,byCode["5000"],input.amount]);
    if(input.paid>0) await client.query("INSERT INTO journal_entry_lines(company_id,journal_entry_id,account_id,credit,credit_functional) VALUES($1,$2,$3,$4,$4)",[DEMO_COMPANY_ID,entry.rows[0].id,byCode["1000"],input.paid]);
    if(outstanding>0) await client.query("INSERT INTO journal_entry_lines(company_id,journal_entry_id,account_id,credit,credit_functional) VALUES($1,$2,$3,$4,$4)",[DEMO_COMPANY_ID,entry.rows[0].id,byCode["2000"],outstanding]);
  }
}


export async function PUT(request: NextRequest, {params}: Ctx) {
  const {resource}=await params;
  let body: Record<string, any>;
  try { body=await request.json(); } catch { return fail("Corps JSON invalide."); }
  try {
    const result=await withDemoTenant(async client=>{
      const id=s(body.id);
      if(!id) throw new Error("Identifiant manquant.");
      if(resource==="clients") return (await client.query(
        "UPDATE customers SET customer_code=$3,display_name=$4,phone=$5,email=$6,billing_address=$7,credit_limit=$8,updated_at=now() WHERE company_id=$1 AND id=$2 RETURNING id",
        [DEMO_COMPANY_ID,id,s(body.code)||null,s(body.name),s(body.phone)||null,s(body.email)||null,s(body.address)||null,n(body.balance)]
      )).rows[0];
      if(resource==="fournisseurs") return (await client.query(
        "UPDATE suppliers SET supplier_code=$3,display_name=$4,phone=$5,email=$6,address=$7 WHERE company_id=$1 AND id=$2 RETURNING id",
        [DEMO_COMPANY_ID,id,s(body.code)||null,s(body.name),s(body.phone)||null,s(body.email)||null,s(body.address)||null]
      )).rows[0];
      if(resource==="produits") return (await client.query(
        "UPDATE products SET sku=$3,name=$4,description=$5,unit_code=$6,sale_price=$7,purchase_cost=$8,tax_rate=$9,updated_at=now() WHERE company_id=$1 AND id=$2 RETURNING id",
        [DEMO_COMPANY_ID,id,s(body.sku)||null,s(body.name),s(body.description)||null,s(body.unit)||"unit",n(body.price),n(body.cost),n(body.tax)/100]
      )).rows[0];
      if(resource==="employes") return (await client.query("UPDATE employees SET employee_code=$3,full_name=$4,job_title=$5,phone=$6,email=$7,salary=$8,currency_code=$9,employment_status=$10,hired_at=$11,updated_at=now() WHERE company_id=$1 AND id=$2 RETURNING id",[DEMO_COMPANY_ID,id,s(body.code)||null,s(body.name),s(body.position)||null,s(body.phone)||null,s(body.email)||null,n(body.salary),s(body.currency)||"HTG",s(body.status)||"active",body.date||null])).rows[0];
      if(resource==="etablissements") return (await client.query(
        "UPDATE locations SET code=$3,name=$4,address=$5,phone=$6 WHERE company_id=$1 AND id=$2 RETURNING id",
        [DEMO_COMPANY_ID,id,s(body.code),s(body.name),s(body.address)||null,s(body.phone)||null]
      )).rows[0];
      if(resource==="parametres") {
        await client.query("UPDATE companies SET legal_name=$2,trade_name=$3,tax_identifier=$4,functional_currency_code=$5,updated_at=now() WHERE id=$1",
          [DEMO_COMPANY_ID,s(body.company)||"OmniKès",s(body.trade_name)||null,s(body.taxId)||null,s(body.currency)||"HTG"]);
        return {id:DEMO_COMPANY_ID};
      }
      throw new Error("Les documents financiers validés ne sont pas modifiables. Créez une écriture de contrepassation.");
    });
    if(!result) return fail("Enregistrement introuvable.",404);
    return NextResponse.json({data:result});
  } catch(error) {
    console.error("OmniKes PUT",resource,error);
    return fail(error instanceof Error?error.message:"Erreur de modification Neon",400);
  }
}

export async function DELETE(request: NextRequest, {params}: Ctx) {
  const {resource}=await params;
  const id=request.nextUrl.searchParams.get("id");
  if(!id) return fail("Identifiant manquant.");
  try {
    const result=await withDemoTenant(async client=>{
      const tables: Record<string,string>={clients:"customers",fournisseurs:"suppliers",produits:"products",etablissements:"locations",employes:"employees"};
      const table=tables[resource];
      if(!table) throw new Error("Suppression interdite pour ce type d'opération. Les mouvements et écritures financières doivent être corrigés par contrepassation.");
      return (await client.query(`UPDATE ${table} SET is_active=false WHERE company_id=$1 AND id=$2 RETURNING id`,[DEMO_COMPANY_ID,id])).rows[0];
    });
    if(!result) return fail("Enregistrement introuvable.",404);
    return NextResponse.json({data:result});
  } catch(error) {
    console.error("OmniKes DELETE",resource,error);
    return fail(error instanceof Error?error.message:"Erreur de suppression Neon",400);
  }
}
