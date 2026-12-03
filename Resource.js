import './Function.extend.js';

var Resource=Function.extend(Promise, function () {
	var _=this(Resource);
	Resource=_[Resource];
	var resourceMembers=_;

	function Resource(name, url, readyMember) {
		if (name instanceof Function) {
			_['base'].call(this, name);
			return;
		}
		let resolve;
		let reject;
		_['base'].call(this, (done, fail) => {
			resolve=done;
			reject=fail;
		})(function () {
			let $this=_(this);
			$this.m_name=name;
			$this.m_url=url;
			$this.m_readyMember=readyMember;
			$this.m_resolve=resolve;
			$this.m_reject=reject;
		});
	}

	_['protected'].Finish=function (error, value) {
		let $this=_(this);
		if (true===$this.m_finished) {
			return;
		}
		$this.m_finished=true;
		clearTimeout($this.m_timeout);
		if (null!==$this.m_objectUrl) {
			URL.revokeObjectURL($this.m_objectUrl);
			$this.m_objectUrl=null;
		}
		if (null!=$this.m_element) {
			$this.m_element.onload=null;
			$this.m_element.onerror=null;
		}
		if (null!=error) {
			if (null!=$this.m_element) {
				$this.m_element.remove();
			}
			$this.m_reject(error);
		}
		else {
			$this.m_resolve(value);
		}
	};

	_['protected'].m_name=null;
	_['protected'].m_url=null;
	_['protected'].m_readyMember=null;
	_['protected'].m_resolve=null;
	_['protected'].m_reject=null;
	_['protected'].m_element=null;
	_['protected'].m_finished=false;
	_['protected'].m_timeout=null;
	_['protected'].m_source=null;
	_['protected'].m_objectUrl=null;

	var Module=Function.extend(Resource, function () {
		var _=this(Module);
		Module=_[Module];

		function Module(name, url, readyMember) {
			if (name instanceof Function) {
				_['base'].apply(this, arguments);
				return;
			}
			_['base'].apply(this, arguments)(function () {
				let $this=_(this);
				let resource=resourceMembers(this);
				if (url instanceof Blob) {
					resource.m_source=url;
					$this.Finish(null, null);
					return;
				}
				if (undefined===url) {
					$this.Finish(null, null);
					return;
				}
				this.Start();
			});
		}

		_['public'].GetName=function () {
			return resourceMembers(this).m_name;
		};

		_['public'].GetSource=function () {
			return resourceMembers(this).m_source;
		};

		_['public'].GetReadyMember=function () {
			return resourceMembers(this).m_readyMember;
		};

		_['public'].SetSource=function (source) {
			resourceMembers(this).m_source=source;
		};

		_['public'].IsLoaded=function () {
			return (this===Module.Default)||(null!=resourceMembers(this).m_element);
		};

		_['public'].Register=function (resource) {
			_(this).m_instances.push(resource);
		};

		_['public'].GetInstance=function (name) {
			return _(this).m_instances.findLast((entry) => entry.GetName()===name);
		};

		_['public'].AddSource=function (name, source) {
			let resource=new Module(name, source);
			this.Register(resource);
			return resource;
		};

		_['public'].Remove=function (name) {
			let instances=_(this).m_instances;
			let index=instances.findLastIndex((entry) => entry.GetName()===name);
			if (0<=index) {
				instances.splice(index, 1);
			}
		};

		_['public'].List=function () {
			return _(this).m_instances.map((entry) => entry.GetName());
		};

		_['public'].Read=async function (name) {
			let resource=this.GetInstance(name);
			if (undefined===resource) {
				throw new Error('Module source not found: '+name);
			}
			let source=resource.GetSource();
			if ((resource===Module.Default)&&(null===source)) {
				source=await (await fetch(import.meta.url)).blob();
				resource.SetSource(source);
			}
			return source.text();
		};

		_['public'].Start=async function () {
			let $this=_(this);
			let resource=resourceMembers(this);
			resource.m_timeout=setTimeout(() => $this.Finish(new Error('External resource initialization timed out')), 15e3);
			try {
				let response=await fetch(resource.m_url);
				if (false===response.ok) {
					throw new Error('Failed to fetch external module: '+resource.m_url+' (HTTP '+response.status+')');
				}
				resource.m_source=new Blob([await response.blob()], {type:'text/javascript'});
				if (true===resource.m_finished) {
					return;
				}
				let capture=`\n;document.currentScript.dispatchEvent(new CustomEvent('ResourceModuleValue', {detail:'undefined'===typeof ${resource.m_name}?undefined:${resource.m_name}}));`;
				resource.m_objectUrl=URL.createObjectURL(new Blob([resource.m_source, capture], {type:'text/javascript'}));
				let element=document.createElement('script');
				let value;
				resource.m_element=element;
				element.id=resource.m_name+'-loader';
				element.async=true;
				element.addEventListener('ResourceModuleValue', (event) => {
					value=event.detail;
				}, {once:true});
				element.onload=async () => {
					try {
						let ready=await $this.Check(value);
						if (true===resource.m_finished) {
							return;
						}
						Module.Default.Register(this);
						$this.Finish(null, ready);
					}
					catch (error) {
						$this.Finish(error);
					}
				};
				element.onerror=() => $this.Finish(new Error('Failed to load external module: '+resource.m_name));
				element.src=resource.m_objectUrl;
				(document.head??document.body??document.documentElement).appendChild(element);
			}
			catch (error) {
				$this.Finish(error);
			}
		};

		_['protected'].Check=async function (value) {
			let ready=await value;
			let resource=resourceMembers(this);
			if ((null==ready)||((undefined!==resource.m_readyMember)&&(null==ready[resource.m_readyMember]))) {
				throw new Error('Module did not expose a ready value: '+resource.m_name);
			}
			return ready;
		};

		_['protected'].m_instances=null;

		Module.Default=new Module('Resource');
		_(Module.Default).m_instances=[Module.Default];
	});

	var Picture=Function.extend(Resource, function () {
		var _=this(Picture);
		Picture=_[Picture];

		function Picture(name) {
			if (name instanceof Function) {
				_['base'].apply(this, arguments);
				return;
			}
			_['base'].apply(this, arguments)(function () {
				this.Start();
			});
		}

		_['public'].Start=async function () {
			let $this=_(this);
			let resource=resourceMembers(this);
			resource.m_timeout=setTimeout(() => $this.Finish(new Error('External resource initialization timed out')), 15e3);
			try {
				resource.m_element=document.createElement('img');
				resource.m_element.id=resource.m_name+'-loader';
				resource.m_element.src=resource.m_url;
				await resource.m_element.decode();
				if (true===resource.m_finished) {
					return;
				}
				if (0===resource.m_element.naturalWidth) {
					throw new Error('Failed to decode external picture');
				}
				$this.Finish(null, resource.m_element);
			}
			catch (error) {
				$this.Finish(error);
			}
		};

	});

	Resource.Module=Module;
	Resource.Picture=Picture;
});

export { Resource };
