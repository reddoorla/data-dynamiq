<script lang="ts">
  import { run } from "svelte/legacy";

  import logo from "$lib/assets/icons/logos/evidence360.svg";
  import bg1 from "$lib/assets/images/digitalBg.jpg";
  import mac from "$lib/assets/images/mac.jpg";
  import collab from "$lib/assets/icons/collab.svg";
  import innov from "$lib/assets/icons/innov1.svg";
  import backlog from "$lib/assets/icons/backlog.svg";
  import hex1 from "$lib/assets/icons/hex1.svg";
  import hex2 from "$lib/assets/icons/hex2.svg";
  import hex3 from "$lib/assets/icons/hex3.svg";
  import folder from "$lib/assets/icons/folder.svg";
  import cloud from "$lib/assets/icons/cloud.svg";
  import report from "$lib/assets/icons/report.svg";
  import media from "$lib/assets/icons/media.svg";
  import api from "$lib/assets/icons/api.svg";
  import bell from "$lib/assets/icons/bell.svg";
  import ai from "$lib/assets/icons/ai.svg";
  import chain from "$lib/assets/icons/chain.svg";
  import finalBg from "$lib/assets/images/finalBg.jpg";
  import ContentWidth from "$lib/components/ContentWidth/ContentWidth.svelte";
  import ContactButton from "$lib/components/Buttons/ContactButton.svelte";
  import TurnstileWidget from "$lib/components/TurnstileWidget.svelte";
  import PrivacyNotice from "$lib/components/PrivacyNotice.svelte";
  import { PRIVACY_PATH } from "$lib/privacy/policy";
  import ScreenWidthImage from "$lib/components/ScreenWidth/ScreenWidthImage.svelte";

  import ContentBox from "$lib/components/FullWidth/ContentBox.svelte";
  import chevronLeft from "$lib/assets/icons/chevron-left.svg";
  import chevronRight from "$lib/assets/icons/chevron-right.svg";
  import { fade } from "svelte/transition";
  import { X } from "@lucide/svelte";
  import { createSwipeAction, type SwipeCustomEvent } from "$utils/swipeAction";
  import { onMount } from "svelte";

  let isEvolveHollow = $state(true);

  let innerWidth: number = $state(0);

  let activeValue = $state(1);
  const setActiveValue = (i: number) => (activeValue = i);
  const dots = $state<HTMLButtonElement[]>([]);
  // The arrow that reaches an end is disabled there, which would drop the keyboard's place, so the
  // focus goes to that item's dot.
  const step = (by: 1 | -1) => {
    activeValue += by;
    if (activeValue === 1 || activeValue === 3)
      dots[activeValue - 1]?.focus({ preventScroll: true });
  };

  run(() => {
    if (activeValue < 1) activeValue = 1;
    if (activeValue > 3) activeValue = 3;
  });

  let sliderNumber = $state((2 - activeValue) * 100);
  let sliderStyleString = $state("transform:translateX(" + sliderNumber + "vw);");
  run(() => {
    sliderNumber = (2 - activeValue) * 100;
    sliderStyleString = "transform:translateX(" + sliderNumber + "vw);";
  });

  const handleSwipe = (e: SwipeCustomEvent) => {
    let direction = e.detail.direction;
    console.log(direction);
    if (direction == "right" && activeValue > 1) activeValue--;
    if (direction == "left" && activeValue < 3) activeValue++;
  };
  const swipe = createSwipeAction(handleSwipe, {
    minSwipeDistance: 20,
    touchAction: "pan-y",
  });

  let isFormOpen = $state(false);
  let submitted = $state(false);
  let submitting = $state(false);
  let errorMsg = $state("");
  let turnstileToken = $state("");

  run(() => {
    if (typeof window !== "undefined") {
      if (isFormOpen) {
        document.body.style.top = `-${window.scrollY}px`;
        document.body.style.position = "fixed";
      } else {
        const scrollY = document.body.style.top;
        document.body.style.position = "";
        document.body.style.top = "";
        window.scrollTo(0, parseInt(scrollY || "0") * -1);
        submitted = false;
        errorMsg = "";
      }
    }
  });

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (submitting) return;
    submitting = true;
    errorMsg = "";
    const myForm = event.target as HTMLFormElement;
    const payload: Record<string, string> = { sourceUrl: window.location.href };
    new FormData(myForm).forEach((value, key) => {
      payload[key] = value.toString();
    });
    // Forward the Turnstile token for central verification (fail-open: a missing
    // token never drops the lead). Kept out of the persisted lead fields — the
    // ingest endpoint reads it transiently into `_meta` only.
    if (turnstileToken) payload["cf-turnstile-response"] = turnstileToken;
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({ ok: false }));
      if (res.ok && data.ok) {
        submitted = true;
        myForm.reset();
      } else {
        errorMsg = data.error ?? "Something went wrong. Please try again.";
      }
    } catch {
      errorMsg = "Network error. Please try again.";
    } finally {
      submitting = false;
    }
  };

  let evolve: HTMLSpanElement | undefined = $state();

  // /contact 301s to /#contact (src/routes/contact): open the modal for it, on load
  // and on an in-page hash change.
  onMount(() => {
    const openOnHash = () => {
      if (window.location.hash !== "#contact") return;
      isFormOpen = true;
      // Drop the hash once it has opened the modal, so a reload does not reopen it.
      // SvelteKit's router still holds #contact as the current hash, so an in-page
      // #contact link would not fire hashchange again: open the modal from an
      // onclick instead if one is ever added.
      history.replaceState(history.state, "", window.location.pathname + window.location.search);
    };
    openOnHash();
    window.addEventListener("hashchange", openOnHash);
    return () => window.removeEventListener("hashchange", openOnHash);
  });

  onMount(() => {
    const handleScroll = () => {
      if (evolve) {
        if (evolve.getBoundingClientRect().top < window.innerHeight / 2) {
          isEvolveHollow = false;
        } else {
          isEvolveHollow = true;
        }
      }
    };

    // Initial check
    handleScroll();

    // Add scroll event listener
    window.addEventListener("scroll", handleScroll);

    // Clean up the event listener when the component is destroyed
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  });
</script>

<svelte:window bind:innerWidth />
<svelte:head><title>Evidence360</title></svelte:head>

<!-- The contact modal stays in the DOM while closed (invisible and inert), so the
     fleet's form-e2e probe finds the form at domcontentloaded. /contact 301s to
     /#contact, which opens it on load. The CSS transition stands in for the old
     `fly` from the left, which only ran on an {#if} mount. -->
<div class="w-screen h-screen top-0 left-0 fixed pointer-events-none z-20">
  {#if isFormOpen}
    <button
      transition:fade
      class="w-full h-full absolute top-0 left-0 bg-black opacity-40 pointer-events-auto"
      onclick={() => (isFormOpen = false)}
    ></button>
  {/if}
  <div
    inert={!isFormOpen}
    class="w-full lg:w-3/5 h-full lg:h-3/5 p-8 lg:p-24 z-20 flex flex-col xl:flex-row items-start fixed top-0 lg:top-[20%] bg-black left-0 gap-16 lg:left-[20%] pointer-events-auto overflow-y-scroll transition-[translate,opacity,visibility] duration-400 ease-out {isFormOpen
      ? 'visible translate-x-0 opacity-100'
      : 'invisible -translate-x-full opacity-0'}"
  >
    <button class="absolute top-6 right-6" onclick={() => (isFormOpen = false)}>
      <X class="text-white hover:text-light transtition bump" size={32} />
    </button>

    <div class="xl:w-1/2 xl:h-4/5 flex flex-col justify-start items-start gap-7">
      <h5 class="text-white">Contact us</h5>
      <p class="text-white">
        We’re here to help you step into the future of data management. Reach out if you have
        questions or would like a demo.
      </p>
      <PrivacyNotice />
    </div>
    <div class="w-full xl:w-1/2 xl:h-4/5">
      <!-- An always-present live region, empty until the thanks renders inside it, so
           a screen reader announces it. It is also the success signal the fleet's
           form-e2e probe waits for. -->
      <div role="status">
        {#if submitted}
          <h5 class="text-primary">
            Thanks for reaching out! <br /> <br />We'll get back to you as soon as we can.
          </h5>
        {/if}
      </div>
      {#if !submitted}
        <form
          class="h-full w-full mt-8 md:mt-0 flex flex-col gap-2 text-white items-start"
          method="POST"
          onsubmit={handleSubmit}
        >
          <label for="name" class="hidden">Name</label>
          <input
            id="name"
            type="text"
            name="name"
            required
            placeholder="NAME"
            class="w-full border-[1px] border-white p-2 rounded-sm mb-4 bg-black"
          />

          <label for="email" class="hidden">Email</label>
          <input
            id="email"
            type="email"
            name="email"
            required
            placeholder="EMAIL"
            class="w-full border-[1px] border-white p-2 rounded-sm mb-4 bg-black"
          />

          <p class="hidden">
            <label>
              Don’t fill this out if you’re human: <input name="bot-field" />
            </label>
          </p>

          <label for="message" class="hidden">Message</label>
          <textarea
            id="message"
            name="message"
            required
            placeholder="YOUR MESSAGE"
            class="min-h-24 w-full bg-black border-[1px] rounded-sm border-white p-1 mb-4"
          ></textarea>

          {#if errorMsg}
            <p role="alert">{errorMsg}</p>
          {/if}

          <!-- Always in the DOM, so the fleet's form-e2e probe finds the mount point at
               domcontentloaded; active only while the modal is open, so a homepage
               visit does not load Cloudflare's script. -->
          <TurnstileWidget active={isFormOpen} onToken={(t) => (turnstileToken = t)} />

          <ContactButton type="submit" text="request info" disabled={submitting} />
        </form>
      {/if}
    </div>
  </div>
</div>

<div class="h-16 w-screen fixed top-0 left-0 z-10">
  <ContentWidth class="h-16 flex flex-row justify-between lg:justify-center items-center relative">
    <button class="h-6" onclick={() => window.scrollTo({ top: 0, left: 0, behavior: "smooth" })}>
      <img src={logo} alt="evidence 360" />
    </button>

    <ContactButton
      text="CONTACT US"
      isSmall
      class="absolute right-0 top-1/2 -translate-y-1/2"
      click={() => (isFormOpen = true)}
    />
  </ContentWidth>
</div>

<ScreenWidthImage image={bg1}>
  <div class="w-full h-full flex flex-col justify-between items-center py-12 md:py-32">
    <div></div>
    <h1 class=" max-w-screen-xl">
      The software system that unifies the Digital Evidence workflow.
    </h1>
    <ContactButton
      text="LET’S ANALYZE"
      isVertical
      click={() =>
        window.scrollTo({
          left: 0,
          top: window.innerHeight,
          behavior: "smooth",
        })}
    />
  </div>
</ScreenWidthImage>
<div class="h-screen w-screen">
  <ContentWidth class="h-full flex flex-col justify-between items-center py-32">
    <h2 class="text-white outlined">
      We Live in an <span
        bind:this={evolve}
        class="{isEvolveHollow
          ? 'text-black'
          : 'text-white'} transition duration-[3200ms] ease-fast-slow"
      >
        Evolving
      </span> Digital Age
    </h2>
    <ContentWidth>
      <div
        use:swipe
        class="w-[300vw] lg:translate-x-0 lg:w-full flex flex-row justify-around lg:justify-between flex-nowrap transition-transform overflow-hidden duration-1000"
        style={innerWidth < 1024 ? sliderStyleString : ""}
      >
        <div class="w-[380px]">
          <ContentBox
            icon={innov}
            labelText="lead with innovation"
            paragraphText="Effectively manage digital evidence in one place without the hassle of jumping between multiple systems and tools."
            class="text-white"
          />
        </div>
        <div class="w-[380px]">
          <ContentBox
            icon={backlog}
            labelText="Say goodbye to backlogs"
            paragraphText="Free your workflow by seamlessly processing files in their native formats using a robust set of native tools."
            class="text-white"
          />
        </div>
        <div class="w-[380px]">
          <ContentBox
            icon={collab}
            labelText="collaborate with ease"
            paragraphText="Save time and money by efficiently sharing digital evidence within and across agencies to help solve cases faster."
            class="text-white"
          />
        </div>
      </div>
      <div
        class="absolute h-10 flex align-middle justify-start xl:left-8 translate-x-[2px] -bottom-4 lg:hidden"
      >
        {#each [1, 2, 3] as item, i (item)}
          <!-- The ::before widens the 10px dot's tap target to 24px without moving it. -->
          <button
            type="button"
            bind:this={dots[i]}
            class="relative h-[10px] w-[10px] border-[1.5px] rounded-full transition-all duration-1000 cursor-pointer hover:opacity-60 mr-4 before:absolute before:-inset-[8.5px] before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white {activeValue ===
            item
              ? 'bg-primary border-primary'
              : 'border-white'}"
            onclick={() => setActiveValue(item)}
            aria-label="Show item {item} of 3"
            aria-current={activeValue === item ? "true" : undefined}
          ></button>
        {/each}
      </div>
      <button
        type="button"
        onclick={() => step(-1)}
        disabled={activeValue === 1}
        aria-label="Previous item"
        class="{activeValue === 1
          ? 'opacity-0 pointer-events-none'
          : ''} lg:hidden absolute left-0 top-[20%] h-6 w-6 rounded-full border-primary border-2 p-1 flex align-middle justify-center cursor-pointer transition duration-500 hover:bg-primary hover:border-primary"
      >
        <img alt="" src={chevronLeft} class="-translate-x-[1px] brightness-200" />
      </button>
      <button
        type="button"
        onclick={() => step(1)}
        disabled={activeValue === 3}
        aria-label="Next item"
        class="{activeValue === 3
          ? 'opacity-0 pointer-events-none'
          : ''} lg:hidden absolute right-0 top-[20%] h-6 w-6 rounded-full border-primary border-2 p-1 flex align-middle cursor-pointer transition duration-500 justify-center hover:bg-primary hover:border-primary"
      >
        <img alt="" src={chevronRight} class="translate-x-[1px] brightness-200" />
      </button>
    </ContentWidth>
    <div></div>
  </ContentWidth>
</div>

<ScreenWidthImage image={mac}>
  <div class="md:w-1/2 md:max-w-[540px] h-full flex flex-col justify-center items-start gap-10">
    <h5 class="text-primary">Finally, the complete evidence workflow.</h5>
    <p class="paragraph-large">
      Evidence360 offers a comprehensive and integrative approach to investigators by providing an
      exhaustive and thorough platform for evidence handling, case tracking, analysis, and
      communication.
    </p>
    <ContactButton click={() => (isFormOpen = true)} text="Contact Us" />
  </div>
</ScreenWidthImage>
<ContentWidth class="flex flex-col items-center justify-evenly gap-24 py-24">
  <img src={logo} class="h-10 my-10" alt="evidence 360" />

  <div class="flex flex-col lg:flex-row justify-around items-center w-full mt-12 mb-24">
    <div class="w-full md:w-[380px]">
      <ContentBox
        icon={hex1}
        labelText="easily intake digital evidence"
        paragraphText="Regardless of the source, you’ll be able to edit any file in its native format so you don’t have to compromise on quality."
        class="text-white"
      />
    </div>
    <div class="w-full md:w-[380px]">
      <ContentBox
        icon={hex2}
        labelText="process in a central e-hub"
        paragraphText="Find all the functions you need in order to manage and analyze data from editing to reporting all in one place."
        class="text-white"
      />
    </div>
    <div class="w-full md:w-[380px]">
      <ContentBox
        icon={hex3}
        labelText="collaborate with agencies"
        paragraphText="Easily work with other vendors, agencies, and consultants using a secure chain of custody to process cases faster and more effectively."
        class="text-white"
      />
    </div>
  </div>

  <h5 class="text-primary">The Complete Experience</h5>
  <div class="w-full max-w-screen-md flex flex-row flex-wrap justify-around items-center gap-16">
    <div class="w-40 h-32 flex flex-col items-center justify-center gap-5">
      <img src={folder} class="w-12 h-12" alt="folder" />
      <h6>automated case management</h6>
    </div>
    <div class="w-40 h-32 flex flex-col items-center justify-center gap-5">
      <img src={cloud} class="w-12 h-12" alt="cloud" />
      <h6>evidence storage</h6>
    </div>
    <div class="w-40 h-32 flex flex-col items-center justify-center gap-5">
      <img src={chain} class="w-12 h-12" alt="chain" />
      <h6>chain of custody</h6>
    </div>
    <div class="w-40 h-32 flex flex-col items-center justify-center gap-5">
      <img src={collab} class="w-12 h-12" alt="collab" />
      <h6>real-time collaboration</h6>
    </div>
    <div class="w-40 h-32 flex flex-col items-center justify-center gap-5">
      <img src={ai} class="w-12 h-12" alt="ai" />
      <h6>ai/machine learning</h6>
    </div>
    <div class="w-40 h-32 flex flex-col items-center justify-center gap-5">
      <img src={bell} class="w-12 h-12" alt="bell" />
      <h6>case status notifications</h6>
    </div>
    <div class="w-40 h-32 flex flex-col items-center justify-center gap-5">
      <img src={api} class="w-12 h-12" alt="api" />
      <h6>third party api</h6>
    </div>
    <div class="w-40 h-32 flex flex-col items-center justify-center gap-5">
      <img src={media} class="w-12 h-12" alt="media" />
      <h6>media analysis</h6>
    </div>
    <div class="w-40 h-32 flex flex-col items-center justify-center gap-5">
      <img src={report} class="w-12 h-12" alt="report" />
      <h6>report writing & templates</h6>
    </div>
  </div>
</ContentWidth>

<ScreenWidthImage image={finalBg}>
  <div class="h-full w-full flex flex-col justify-between items-center">
    <div></div>
    <div></div>
    <h2 class="text-white max-w-[960px]">
      Reduce Backlog, Boost Productivity, and Unify Your Team
    </h2>
    <ContactButton click={() => (isFormOpen = true)} text="Contact Us" />
    <footer class="label text-white mb-4">
      ©{new Date().getFullYear()} Data Dynamiq | All Rights Reserved |
      <a href={PRIVACY_PATH} class="text-inherit [font-size:inherit] underline hover:text-light">
        Privacy Policy
      </a>
    </footer>
  </div>
</ScreenWidthImage>

<style>
  .outlined {
    color: black;
    background-color: black;
    text-shadow:
      -0.5px -0.5px 0 white,
      0.5px -0.5px 0 white,
      -0.5px 0.5px 0 white,
      0.5px 0.5px 0 white;
    letter-spacing: 0.4px;
  }
</style>
