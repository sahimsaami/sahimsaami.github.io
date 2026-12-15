(() => {
  const {
    AdditiveBlending, AmbientLight, BoxGeometry, BufferGeometry, CatmullRomCurve3, DirectionalLight,
    EdgesGeometry, Float32BufferAttribute, FogExp2, GridHelper, Group, LineBasicMaterial,
    LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Points,
    PointsMaterial, Scene, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer
  } = window.PortfolioThree;
  const lime = 0xc6ff00;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 720px)');
  const origin = new Vector3();

  function scatter(count, spread, center, size, color) {
    const positions = [];
    for (let i = 0; i < count; i++) {
      positions.push(
        center[0] + (Math.random() - .5) * spread[0],
        center[1] + (Math.random() - .5) * spread[1],
        center[2] + (Math.random() - .5) * spread[2]
      );
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    return new Points(geometry, new PointsMaterial({ color, size, transparent: true, opacity: .43, depthWrite: false }));
  }

  function wireCube(size, color) {
    const solid = new BoxGeometry(size, size, size);
    const geometry = new EdgesGeometry(solid);
    solid.dispose();
    return new LineSegments(geometry, new LineBasicMaterial({ color, transparent: true, opacity: .62 }));
  }

  function heroWorld(scene, camera, canvas, lowDetail) {
    const ornaments = new Group();
    const section = canvas.closest('.hero');
    const light = new DirectionalLight(0xebf1df, 3.2);
    const fill = new DirectionalLight(lime, 1.8);
    const particles = scatter(lowDetail ? 28 : 92, [16, 8, 8], [2, .4, -2], .033, 0xc2ea88);
    const ring = new Mesh(new TorusGeometry(.66, .009, 5, 65), new MeshBasicMaterial({
      color: 0xcdd4ce, transparent: true, opacity: .66
    }));
    const innerRing = new Mesh(new TorusGeometry(.48, .007, 5, 56), new MeshBasicMaterial({
      color: lime, transparent: true, opacity: .48
    }));
    const sphere = new Mesh(new SphereGeometry(.24, 20, 13), new MeshStandardMaterial({
      color: 0x7d8673, roughness: .32, metalness: .75
    }));
    const cube = wireCube(.34, 0xd3e0ba);
    const smallCube = wireCube(.11, lime);
    const markers = new Mesh(new BoxGeometry(.054, .054, .054), new MeshBasicMaterial({
      color: lime, transparent: true, opacity: .8
    }));
    const anchors = [
      { object: ring, x: .79, y: -.58, z: -1.2 },
      { object: innerRing, x: .79, y: -.58, z: -1.2 },
      { object: cube, x: -.81, y: .62, z: -.7 },
      { object: sphere, x: .82, y: .58, z: .1 },
      { object: smallCube, x: .63, y: .76, z: -.4 },
      { object: markers, x: -.86, y: -.63, z: -1.5 }
    ];

    camera.position.set(0, 0, 9.4);
    light.position.set(-2, 4, 4);
    fill.position.set(5, 1.8, -3);
    scene.add(new AmbientLight(0x899490, .55), light, fill, particles, ornaments);
    anchors.forEach(anchor => ornaments.add(anchor.object));

    return {
      resize() {
        const height = 9.4 * Math.tan(camera.fov * Math.PI / 360);
        for (const { object, x, y, z } of anchors) {
          object.position.set(x * height * camera.aspect, height * y, z);
          object.scale.setScalar(lowDetail ? .71 : 1);
        }
      },
      tick(time) {
        const x = Number(section.dataset.sceneX || 0);
        const y = Number(section.dataset.sceneY || 0);
        const travel = Number(section.dataset.sceneProgress || 0);
        camera.position.x += (x * .71 - camera.position.x) * .055;
        camera.position.y += (-y * .41 + travel * .7 - camera.position.y) * .055;
        camera.position.z += (9.4 + travel * 1.5 - camera.position.z) * .055;
        camera.lookAt(origin);
        cube.rotation.set(.32 + time * .24, time * .21, .5);
        smallCube.rotation.set(.6, time * -.32, .25);
        ring.rotation.set(1.02, .38, time * .12);
        innerRing.rotation.set(.65, time * .2, .4);
        sphere.position.y += Math.sin(time * .65) * .0016;
        particles.rotation.y = Math.sin(time * .11) * .09;
      }
    };
  }

  function aboutWorld(scene, camera, canvas, lowDetail) {
    const about = canvas.closest('[data-about]');
    const horizon = new Group();
    const grid = new GridHelper(72, lowDetail ? 28 : 44, 0x42552a, 0x344426);
    const guide = new Vector3(0, .45, -3);
    const curve = new CatmullRomCurve3([
      new Vector3(6, .055, 9), new Vector3(4.5, .075, 3.4), new Vector3(1.2, .13, -2.2),
      new Vector3(4, .16, -6.5), new Vector3(6.6, .09, -12), new Vector3(4.7, .07, -22)
    ]);
    const layers = [
      { radius: .018, opacity: .85 },
      { radius: .065, opacity: .19 },
      { radius: .17, opacity: .052 }
    ];
    const orbit = new Mesh(new TorusGeometry(2.5, .01, 4, 70), new MeshBasicMaterial({
      color: lime, transparent: true, opacity: .34
    }));
    const globe = new Mesh(new SphereGeometry(1.55, lowDetail ? 13 : 20, 12), new MeshBasicMaterial({
      color: 0x90ba40, wireframe: true, transparent: true, opacity: .14
    }));
    const beacon = new Mesh(new SphereGeometry(.085, 10, 7), new MeshBasicMaterial({ color: lime }));

    for (const { radius, opacity } of layers) {
      const geometry = new TubeGeometry(curve, lowDetail ? 34 : 62, radius, 6);
      const material = new MeshBasicMaterial({
        color: lime, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false
      });
      scene.add(new Mesh(geometry, material));
    }

    scene.fog = new FogExp2(0x0b1009, .056);
    scene.add(grid, horizon, beacon, scatter(lowDetail ? 42 : 115, [37, 10, 50], [1, 2, -13], .04, 0xcaf283));
    horizon.position.set(4.8, 2.6, -11.5);
    horizon.add(globe, orbit);
    camera.position.set(1, 4.7, 11);
    orbit.rotation.set(1.02, -.4, .78);

    return {
      resize() { horizon.scale.setScalar(camera.aspect < 1 ? .75 : 1); },
      tick(time) {
        const index = Number(about.dataset.aboutIndex || 0);
        camera.position.x += (1 + index * .71 - camera.position.x) * .038;
        camera.position.y += (4.7 + index * .12 - camera.position.y) * .038;
        camera.position.z += (11 - index * .32 - camera.position.z) * .038;
        guide.x += (index * .44 - guide.x) * .038;
        camera.lookAt(guide);
        orbit.rotation.z = .78 + time * .07;
        globe.rotation.y = time * .14;
        curve.getPointAt((time * .052) % 1, beacon.position);
        beacon.position.y += .035;
      }
    };
  }

  function mount(canvas) {
    if (reducedMotion.matches) return;
    let renderer;
    const lowDetail = compact.matches;
    try {
      renderer = new WebGLRenderer({
        canvas, alpha: true, antialias: !lowDetail, powerPreference: 'low-power'
      });
    } catch { return; }

    renderer.setClearColor(0, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowDetail ? 1.05 : 1.45));
    const scene = new Scene();
    const camera = new PerspectiveCamera(43, 1, .1, 72);
    const world = canvas.dataset.world === 'hero'
      ? heroWorld(scene, camera, canvas, lowDetail)
      : aboutWorld(scene, camera, canvas, lowDetail);
    let visible = false;
    let running = false;
    let lost = false;
    let last = 0;
    let time = 0;
    let shown = false;

    function resize() {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      world.resize();
    }

    function tick(timestamp) {
      if (timestamp - last < (lowDetail ? 32 : 12)) return;
      time += last ? Math.min((timestamp - last) * .001, .06) : 0;
      last = timestamp;
      world.tick(time);
      renderer.render(scene, camera);
      if (!shown) {
        shown = true;
        canvas.classList.add('is-rendering');
      }
    }

    function synchronize() {
      const next = visible && !document.hidden && !reducedMotion.matches && !lost;
      if (next === running) return;
      running = next;
      last = 0;
      renderer.setAnimationLoop(running ? tick : null);
    }

    function onContextLost() {
      lost = true;
      canvas.classList.remove('is-rendering');
      synchronize();
    }

    function onContextRestored() {
      lost = false;
      shown = false;
      synchronize();
    }

    function onPreferenceChange() {
      canvas.classList.toggle('is-rendering', !reducedMotion.matches && shown && !lost);
      synchronize();
    }

    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      synchronize();
    });
    const dimensions = new ResizeObserver(resize);
    visibility.observe(canvas);
    dimensions.observe(canvas);
    resize();
    document.addEventListener('visibilitychange', synchronize);
    reducedMotion.addEventListener('change', onPreferenceChange);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    function dispose(event) {
      if (event.persisted) return;
      removeEventListener('pagehide', dispose);
      document.removeEventListener('visibilitychange', synchronize);
      reducedMotion.removeEventListener('change', onPreferenceChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      visibility.disconnect();
      dimensions.disconnect();
      renderer.setAnimationLoop(null);
      scene.traverse(object => {
        object.geometry?.dispose();
        object.material?.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    }

    addEventListener('pagehide', dispose);
  }

  window.PortfolioScenes = { mount };
})();
