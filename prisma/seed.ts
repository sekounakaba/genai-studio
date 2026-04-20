// ─── Prisma Database Seed ────────────────────────────────────────────────
// Seeds the database with initial data for development.
// © 2024 Sekouna KABA - DataSphere Innovation

import { PrismaClient, SubscriptionTier, AIProvider } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // ─── Create Demo User ───────────────────────────────────────────────
  const demoUser = await prisma.user.upsert({
    where: { email: "demo@datasphereinnovation.fr" },
    update: {},
    create: {
      email: "demo@datasphereinnovation.fr",
      name: "Sekouna KABA",
      firstName: "Sekouna",
      lastName: "KABA",
      avatar: null,
      emailVerified: new Date(),
      preferredLanguage: "fr",
      theme: "dark",
    },
  });

  // ─── Create Demo Organization ───────────────────────────────────────
  const org = await prisma.organization.upsert({
    where: { slug: "datasphere-innovation" },
    update: {},
    create: {
      name: "DataSphere Innovation",
      slug: "datasphere-innovation",
      description: "Startup innovante specialisee dans les solutions IA et la transformation digitale.",
      website: "https://datasphereinnovation.fr",
    },
  });

  // Link user to org
  await prisma.user.update({
    where: { id: demoUser.id },
    data: { organizationId: org.id, role: "SUPER_ADMIN" },
  });

  // ─── Create Free Subscription ───────────────────────────────────────
  await prisma.subscription.upsert({
    where: { id: `sub_free_${demoUser.id}` },
    update: {},
    create: {
      id: `sub_free_${demoUser.id}`,
      stripeSubscriptionId: `sub_free_${demoUser.id}`,
      stripeCustomerId: `cus_free_${demoUser.id}`,
      stripePriceId: "free",
      stripeCurrentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      tier: SubscriptionTier.FREE,
      status: "ACTIVE",
      userId: demoUser.id,
      limits: {
        textGenerations: 50,
        imageGenerations: 10,
        audioMinutes: 5,
        videoGenerations: 0,
        storageMb: 1024,
        teamMembers: 1,
      },
    },
  });

  // ─── Create Prompt Templates ────────────────────────────────────────
  const templates = [
    {
      name: "Article de Blog SEO",
      description: "Genere un article de blog optimise pour le SEO avec structure H1-H3",
      category: "copywriting",
      tags: ["blog", "seo", "marketing", "content"],
      prompt: "Redige un article de blog complet sur le sujet suivant, optimise pour le SEO. Inclus un titre H1 accrocheur, des sous-titres H2 et H3, des paragraphes bien structures, et une meta-description de 155 caracteres.\n\nSujet: {{sujet}}\nTone: {{tone}}\nLongueur: {{longueur}} mots",
      systemPrompt: "Tu es un redacteur SEO expert. Tu ecris du contenu engageant, optimise pour les moteurs de recherche, avec une structure claire et un style captivant.",
      variables: JSON.stringify([
        { name: "sujet", type: "text", label: "Sujet de l'article", required: true },
        { name: "tone", type: "select", label: "Tone", options: ["Professionnel", "Decontracte", "Educatif", "Persuasif"], default: "Professionnel" },
        { name: "longueur", type: "number", label: "Longueur (mots)", default: 1500, min: 500, max: 5000 },
      ]),
      isPublic: true,
      isOfficial: true,
      userId: demoUser.id,
    },
    {
      name: "Description Produit E-commerce",
      description: "Cree des descriptions de produits persuasives pour votre boutique en ligne",
      category: "copywriting",
      tags: ["ecommerce", "produit", "marketing", "vente"],
      prompt: "Redige une description de produit persuasive pour le produit suivant. Inclus les points forts, les avantages, et un appel a l'action.\n\nProduit: {{produit}}\nMarque: {{marque}}\nPrix: {{prix}} EUR\nPublic cible: {{public}}",
      systemPrompt: "Tu es un copywriter specialise en e-commerce. Tu rediges des descriptions persuasives qui convertissent les visiteurs en acheteurs.",
      variables: JSON.stringify([
        { name: "produit", type: "text", label: "Nom du produit", required: true },
        { name: "marque", type: "text", label: "Marque" },
        { name: "prix", type: "number", label: "Prix (EUR)" },
        { name: "public", type: "text", label: "Public cible" },
      ]),
      isPublic: true,
      isOfficial: true,
      userId: demoUser.id,
    },
    {
      name: "Code React Component",
      description: "Genere des composants React TypeScript avec Tailwind CSS",
      category: "code",
      tags: ["react", "typescript", "tailwind", "frontend", "code"],
      prompt: "Cree un composant React TypeScript avec les specifications suivantes. Utilise Tailwind CSS pour le styling. Inclus les types TypeScript, les props interfaces, et des commentaires.\n\nComposant: {{composant}}\nFonctionnalite: {{fonctionnalite}}",
      systemPrompt: "Tu es un developpeur React/TypeScript senior. Tu ecris du code propre, type-safe, avec des meilleures pratiques et des composants reutilisables.",
      variables: JSON.stringify([
        { name: "composant", type: "text", label: "Nom du composant", required: true },
        { name: "fonctionnalite", type: "text", label: "Description de la fonctionnalite", required: true },
      ]),
      provider: AIProvider.OPENAI,
      model: "gpt-4-turbo",
      isPublic: true,
      isOfficial: true,
      userId: demoUser.id,
    },
    {
      name: "Script Video YouTube",
      description: "Redige un script complet pour une video YouTube engageante",
      category: "creative",
      tags: ["youtube", "video", "script", "content"],
      prompt: "Redige un script complet de video YouTube sur le sujet suivant. Inclus l'intro (hook), le developpement, et la conclusion avec appel a l'action.\n\nSujet: {{sujet}}\nDuree cible: {{duree}} minutes\nStyle: {{style}}",
      systemPrompt: "Tu es un createur de contenu YouTube experimente. Tu rediges des scripts captivants qui maximisent la retention d'audience.",
      variables: JSON.stringify([
        { name: "sujet", type: "text", label: "Sujet de la video", required: true },
        { name: "duree", type: "number", label: "Duree cible (minutes)", default: 10 },
        { name: "style", type: "select", label: "Style", options: ["Educatif", "Divertissant", "Vlog", "Tutoriel"], default: "Educatif" },
      ]),
      isPublic: true,
      isOfficial: true,
      userId: demoUser.id,
    },
    {
      name: "Fiche Metier",
      description: "Genere une fiche metier detaillee pour le recrutement RH",
      category: "business",
      tags: ["rh", "recrutement", "metier", "entreprise"],
      prompt: "Cree une fiche de poste professionnelle et attractive pour le poste suivant.\n\nPoste: {{poste}}\nDepartement: {{departement}}\nType de contrat: {{contrat}}\nRemote: {{remote}}",
      systemPrompt: "Tu es un expert en ressources humaines specialise en recrutement tech. Tu rediges des fiches de poste attractives et precises.",
      variables: JSON.stringify([
        { name: "poste", type: "text", label: "Intitule du poste", required: true },
        { name: "departement", type: "text", label: "Departement" },
        { name: "contrat", type: "select", label: "Type de contrat", options: ["CDI", "CDD", "Freelance", "Stage", "Alternance"] },
        { name: "remote", type: "select", label: "Remote", options: ["Oui, 100%", "Hybride", "Non"] },
      ]),
      isPublic: true,
      isOfficial: true,
      userId: demoUser.id,
    },
  ];

  for (const template of templates) {
    await prisma.promptTemplate.upsert({
      where: { id: `tpl_${template.name.toLowerCase().replace(/\s+/g, "_")}` },
      update: {},
      create: {
        id: `tpl_${template.name.toLowerCase().replace(/\s+/g, "_")}`,
        ...template,
      },
    });
  }

  // ─── Create Sample Generations ──────────────────────────────────────
  const sampleGenerations = [
    {
      id: "gen_sample_text_001",
      type: "TEXT",
      status: "COMPLETED",
      prompt: "Redige un article de blog sur les tendances IA 2024",
      provider: AIProvider.OPENAI,
      model: "gpt-4-turbo",
      outputText: "L'intelligence artificielle connait une croissance sans precedent en 2024. Voici les 5 tendances majeures qui transforment le paysage technologique...",
      inputTokens: 24,
      outputTokens: 512,
      costUsd: 0.018,
      userId: demoUser.id,
      organizationId: org.id,
      creatorId: demoUser.id,
      completedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    },
    {
      id: "gen_sample_image_001",
      type: "IMAGE",
      status: "COMPLETED",
      prompt: "Futuristic cityscape at sunset, cyberpunk style, ultra detailed, 4K",
      provider: AIProvider.OPENAI,
      model: "dall-e-3",
      outputUrl: "https://via.placeholder.com/1024x1024",
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0.04,
      userId: demoUser.id,
      organizationId: org.id,
      creatorId: demoUser.id,
      completedAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
    },
    {
      id: "gen_sample_audio_001",
      type: "AUDIO",
      status: "COMPLETED",
      prompt: "Bienvenue dans GenAI Studio, votre plateforme de creation IA multi-modale.",
      provider: AIProvider.ELEVENLABS,
      model: "eleven_multilingual_v2",
      outputUrl: "https://example.com/audio/welcome.mp3",
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0.006,
      userId: demoUser.id,
      organizationId: org.id,
      creatorId: demoUser.id,
      completedAt: new Date(Date.now() - 6 * 60 * 60 * 1000),
    },
  ];

  for (const gen of sampleGenerations) {
    await prisma.generation.upsert({
      where: { id: gen.id },
      update: {},
      create: gen,
    });
  }

  console.log("Database seeded successfully!");
  console.log(`- User: ${demoUser.email}`);
  console.log(`- Organization: ${org.name}`);
  console.log(`- Templates: ${templates.length}`);
  console.log(`- Sample Generations: ${sampleGenerations.length}`);
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
